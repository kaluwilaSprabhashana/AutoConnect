import {
  collection, query, where, getDocs, getDoc, doc,
  addDoc, updateDoc, deleteDoc, serverTimestamp
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { db, storage } from "../firebase/config";

const vehiclesRef = collection(db, "vehicles");

// All vehicles that belong to one owner (newest first)
export async function getMyVehicles(ownerId) {
  const q = query(vehiclesRef, where("ownerId", "==", ownerId));
  const snap = await getDocs(q);

  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
}

// One vehicle, only if it belongs to this owner
export async function getVehicle(id, ownerId) {
  const snap = await getDoc(doc(db, "vehicles", id));
  if (!snap.exists()) throw new Error("Vehicle not found.");

  const data = snap.data();
  if (data.ownerId !== ownerId) {
    throw new Error("You do not have permission to view this vehicle.");
  }
  return { id: snap.id, ...data };
}

async function uploadVehicleImage(ownerId, file) {
  const storageRef = ref(storage, `vehicles/${ownerId}/${Date.now()}_${file.name}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

async function deleteImageSafely(imageUrl) {
  try {
    await deleteObject(ref(storage, imageUrl));
  } catch (err) {
    // Not fatal: the vehicle record is what matters
    console.warn("Could not delete image:", err);
  }
}

export async function createVehicle(ownerId, data, imageFile) {
  const imageUrl = imageFile ? await uploadVehicleImage(ownerId, imageFile) : "";

  return addDoc(vehiclesRef, {
    ...data,
    ownerId,
    imageUrl,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
}

export async function updateVehicle(id, ownerId, data, newImageFile, oldImageUrl) {
  let imageUrl = oldImageUrl || "";

  if (newImageFile) {
    imageUrl = await uploadVehicleImage(ownerId, newImageFile);
    if (oldImageUrl) await deleteImageSafely(oldImageUrl);
  }

  await updateDoc(doc(db, "vehicles", id), {
    ...data,
    imageUrl,
    updatedAt: serverTimestamp()
  });
}

export async function deleteVehicle(id, imageUrl) {
  await deleteDoc(doc(db, "vehicles", id));
  if (imageUrl) await deleteImageSafely(imageUrl);
}
