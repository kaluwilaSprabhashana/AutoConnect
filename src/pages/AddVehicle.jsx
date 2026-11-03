import { useState } from "react";
import { collection, addDoc } from "firebase/firestore";
import { auth, db } from "../firebase/config";

function AddVehicle() {
  const [manufacturer, setManufacturer] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [registrationNumber, setRegistrationNumber] =
    useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await addDoc(collection(db, "vehicles"), {
        ownerId: auth.currentUser.uid,
        manufacturer: manufacturer,
        model: model,
        year: year,
        registrationNumber: registrationNumber
      });

      alert("Vehicle added successfully!");

      setManufacturer("");
      setModel("");
      setYear("");
      setRegistrationNumber("");

    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <div className="form-container">

      <h2>Add Vehicle</h2>

      <form onSubmit={handleSubmit}>

        <input
          placeholder="Manufacturer"
          value={manufacturer}
          onChange={(e) =>
            setManufacturer(e.target.value)
          }
          required
        />

        <input
          placeholder="Model"
          value={model}
          onChange={(e) =>
            setModel(e.target.value)
          }
          required
        />

        <input
          type="number"
          placeholder="Year"
          value={year}
          onChange={(e) =>
            setYear(e.target.value)
          }
          required
        />

        <input
          placeholder="Registration Number"
          value={registrationNumber}
          onChange={(e) =>
            setRegistrationNumber(e.target.value)
          }
          required
        />

        <button type="submit">
          Add Vehicle
        </button>

      </form>

    </div>
  );
}

export default AddVehicle;