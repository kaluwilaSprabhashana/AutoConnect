import { useState, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  CarFront,
  User,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Phone,
} from "lucide-react";

import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";

import { auth, db } from "../firebase/config";
import "./Register.css";

const REGISTER_CONTENT = {
  vehicles: {
    label: "VEHICLE MANAGEMENT",
    title: "Manage Your Vehicles",
    subtitle: "Create a Vehicle Owner account to register your vehicles and track service history.",
    defaultRole: "owner",
  },
  bookings: {
    label: "SERVICE BOOKINGS",
    title: "Book Vehicle Services",
    subtitle: "Create an account to browse nearby service stations and schedule appointments.",
    defaultRole: "owner",
  },
  emergency: {
    label: "ROADSIDE ASSISTANCE",
    title: "Get Emergency Help",
    subtitle: "Register now to request fast roadside assistance and live mechanic tracking.",
    defaultRole: "owner",
  },
  mechanics: {
    label: "CONNECT WITH MECHANICS",
    title: "Find Trusted Mechanics",
    subtitle: "Sign up to connect with verified mechanics and automotive service providers.",
    defaultRole: "owner",
  },
  default: {
    label: "CREATE YOUR ACCOUNT",
    title: "Get Started",
    subtitle: "Fill in your details to join AutoConnect.",
    defaultRole: "owner",
  },
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Accepts: +94 77 123 4567, 0771234567, 077-123-4567, (077) 123 4567
const PHONE_REGEX = /^[+]?[\d\s\-().]{7,20}$/;
const NAME_REGEX = /^[a-zA-Z\u00C0-\u024F .'-]{2,80}$/;

export default function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const from = searchParams.get("from");
  const pageContent = REGISTER_CONTENT[from] || REGISTER_CONTENT.default;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  // FIXED: was useState("pageContent.defaultRole")
  const [role, setRole] = useState(pageContent.defaultRole);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // ---------- LIVE VALIDATION ----------
  // Computed on every render, no state needed — cheap and always up to date.
  const validations = useMemo(
    () => ({
      name:
        !name.trim()
          ? "Full name is required."
          : !NAME_REGEX.test(name.trim())
          ? "Enter a valid name (letters only, at least 2 characters)."
          : "",
      email:
        !email.trim()
          ? "Email address is required."
          : !EMAIL_REGEX.test(email.trim())
          ? "Enter a valid email address (e.g. you@example.com)."
          : "",
      phone:
        !phone.trim()
          ? "Phone number is required."
          : !PHONE_REGEX.test(phone.trim())
          ? "Enter a valid phone number (7–20 digits)."
          : "",
      password:
        !password
          ? "Password is required."
          : password.length < 6
          ? "Password must be at least 6 characters."
          : password.length > 72
          ? "Password must be at most 72 characters."
          : "",
      confirmPassword:
        !confirmPassword
          ? "Please confirm your password."
          : confirmPassword !== password
          ? "Passwords do not match."
          : "",
      role:
        !["owner", "mechanic", "company"].includes(role)
          ? "Select an account type."
          : "",
    }),
    [name, email, phone, password, confirmPassword, role]
  );

  const isFormValid = Object.values(validations).every((v) => v === "");

  // ---------- HELPERS ----------
  const setField = (setter, key) => (e) => {
    setter(e.target.value);
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: "" }));
    }
    if (error) setError("");
  };

  const handleBlur = (key) => () => {
    setFieldErrors((prev) => ({ ...prev, [key]: validations[key] }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Check ALL fields on submit and show errors
    if (!isFormValid) {
      const all = {};
      Object.keys(validations).forEach((k) => {
        if (validations[k]) all[k] = validations[k];
      });
      setFieldErrors(all);

      // Scroll the first bad field into view for accessibility
      const firstKey = Object.keys(validations).find((k) => validations[k]);
      const el = document.querySelector(`[data-field="${firstKey}"]`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });

      return;
    }

    setLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      const user = userCredential.user;

      await setDoc(doc(db, "users", user.uid), {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        role,
        accountStatus: "active",
        verificationStatus: role === "owner" ? "verified" : "pending",
        createdAt: serverTimestamp(),
      });

      await signOut(auth);

      alert("Account created successfully! Please sign in.");
      navigate("/login");
    } catch (err) {
      switch (err.code) {
        case "auth/email-already-in-use":
          setFieldErrors((prev) => ({
            ...prev,
            email: "This email is already registered.",
          }));
          break;
        case "auth/invalid-email":
          setFieldErrors((prev) => ({
            ...prev,
            email: "Please enter a valid email address.",
          }));
          break;
        case "auth/weak-password":
          setFieldErrors((prev) => ({
            ...prev,
            password: "Please choose a stronger password (at least 6 characters).",
          }));
          break;
        case "auth/operation-not-allowed":
          setError("Email/password sign-up is disabled. Contact support.");
          break;
        case "auth/network-request-failed":
          setError("Network error. Check your connection and try again.");
          break;
        default:
          setError("Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Determine which fields to show errors for
  const showError = (key) => fieldErrors[key] || "";

  return (
    <div className="register-page">
      {/* Left Visual Section */}
      <div className="register-visual">
        <div className="register-visual-overlay"></div>

        <Link to="/" className="register-back-home">
          <ArrowLeft size={17} />
          Back to Home
        </Link>

        <div className="register-visual-content">
          <span className="register-visual-label">
            <span className="register-status-dot"></span>
            JOIN THE AUTOCONNECT COMMUNITY
          </span>

          <h1>
            Your Vehicle.
            <br />
            Your <span>Control.</span>
          </h1>

          <p>
            Create your account and experience a smarter way to manage vehicle
            services, connect with mechanics and get roadside assistance.
          </p>

          <div className="register-benefits">
            <div>
              <ShieldCheck size={20} />
              <span>Reliable Vehicle Care</span>
            </div>

            <div>
              <CarFront size={20} />
              <span>Easy Vehicle Management</span>
            </div>

            <div>
              <Phone size={20} />
              <span>Convenient Service Access</span>
            </div>
          </div>
        </div>

        <span className="register-image-caption">
          AUTOCONNECT / START YOUR JOURNEY
        </span>
      </div>

      {/* Right Registration Section */}
      <div className="register-form-section">
        <div className="register-form-top">
          <Link to="/" className="register-brand">
            <span className="register-brand-icon">
              <CarFront size={24} />
            </span>
            <span>
              Auto<span>Connect</span>
            </span>
          </Link>

          <span className="register-top-text">
            Already registered?
            <Link to="/login"> Sign In</Link>
          </span>
        </div>

        <div className="register-form-container">
          <div className="register-heading">
            <span className="register-small-label">{pageContent.label}</span>
            <h2>{pageContent.title}</h2>
            <p>{pageContent.subtitle}</p>
          </div>

          <form onSubmit={handleSubmit} className="register-form" noValidate>
            {/* Full Name */}
            <div
              className={`register-input-group ${
                showError("name") ? "has-error" : ""
              }`}
              data-field="name"
            >
              <label htmlFor="register-name">Full Name</label>
              <div className="register-input-wrapper">
                <User size={19} />
                <input
                  id="register-name"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={setField(setName, "name")}
                  onBlur={handleBlur("name")}
                  autoComplete="name"
                  maxLength={80}
                  aria-invalid={!!showError("name")}
                />
              </div>
              {showError("name") && (
                <span className="register-field-error">{showError("name")}</span>
              )}
            </div>

            {/* Email */}
            <div
              className={`register-input-group ${
                showError("email") ? "has-error" : ""
              }`}
              data-field="email"
            >
              <label htmlFor="register-email">Email Address</label>
              <div className="register-input-wrapper">
                <Mail size={19} />
                <input
                  id="register-email"
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={setField(setEmail, "email")}
                  onBlur={handleBlur("email")}
                  autoComplete="email"
                  maxLength={254}
                  aria-invalid={!!showError("email")}
                />
              </div>
              {showError("email") && (
                <span className="register-field-error">{showError("email")}</span>
              )}
            </div>

            {/* Phone */}
            <div
              className={`register-input-group ${
                showError("phone") ? "has-error" : ""
              }`}
              data-field="phone"
            >
              <label htmlFor="register-phone">Phone Number</label>
              <div className="register-input-wrapper">
                <Phone size={19} />
                <input
                  id="register-phone"
                  type="tel"
                  placeholder="e.g. +94 77 123 4567"
                  value={phone}
                  onChange={setField(setPhone, "phone")}
                  onBlur={handleBlur("phone")}
                  autoComplete="tel"
                  maxLength={20}
                  aria-invalid={!!showError("phone")}
                />
              </div>
              {showError("phone") && (
                <span className="register-field-error">{showError("phone")}</span>
              )}
            </div>

            {/* Account Role */}
            <div
              className={`register-input-group ${
                showError("role") ? "has-error" : ""
              }`}
              data-field="role"
            >
              <label htmlFor="register-role">Account Type</label>
              <select
                id="register-role"
                className="register-select"
                value={role}
                onChange={setField(setRole, "role")}
                onBlur={handleBlur("role")}
                aria-invalid={!!showError("role")}
              >
                <option value="owner">Vehicle Owner</option>
                <option value="mechanic">Individual Mechanic</option>
                <option value="company">Service Company</option>
              </select>
              {showError("role") && (
                <span className="register-field-error">{showError("role")}</span>
              )}
            </div>

            {/* Password */}
            <div
              className={`register-input-group ${
                showError("password") ? "has-error" : ""
              }`}
              data-field="password"
            >
              <label htmlFor="register-password">Password</label>
              <div className="register-input-wrapper">
                <LockKeyhole size={19} />
                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password (min. 6 characters)"
                  value={password}
                  onChange={setField(setPassword, "password")}
                  onBlur={handleBlur("password")}
                  autoComplete="new-password"
                  maxLength={72}
                  aria-invalid={!!showError("password")}
                />
                <button
                  type="button"
                  className="register-password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {showError("password") ? (
                <span className="register-field-error">
                  {showError("password")}
                </span>
              ) : (
                password && (
                  <span className="register-field-hint">
                    Password strength:{" "}
                    <strong>
                      {password.length < 6
                        ? "Weak"
                        : /[A-Z]/.test(password) && /[0-9]/.test(password)
                        ? "Strong"
                        : "OK"}
                    </strong>
                  </span>
                )
              )}
            </div>

            {/* Confirm Password */}
            <div
              className={`register-input-group ${
                showError("confirmPassword") ? "has-error" : ""
              }`}
              data-field="confirmPassword"
            >
              <label htmlFor="register-confirm-password">
                Confirm Password
              </label>
              <div className="register-input-wrapper">
                <LockKeyhole size={19} />
                <input
                  id="register-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={setField(setConfirmPassword, "confirmPassword")}
                  onBlur={handleBlur("confirmPassword")}
                  autoComplete="new-password"
                  maxLength={72}
                  aria-invalid={!!showError("confirmPassword")}
                />
                <button
                  type="button"
                  className="register-password-toggle"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
              {showError("confirmPassword") && (
                <span className="register-field-error">
                  {showError("confirmPassword")}
                </span>
              )}
            </div>

            {error && <div className="register-error">{error}</div>}

            <button
              type="submit"
              className="register-submit-btn"
              disabled={loading || !isFormValid}
            >
              {loading ? "Creating Account..." : "Create Account"}
              {!loading && <ArrowRight size={18} />}
            </button>

            <p className="register-terms">
              By creating an account, you agree to AutoConnect's Terms of
              Service and Privacy Policy.
            </p>
          </form>

          <div className="register-security-note">
            <ShieldCheck size={18} />
            <p>
              Your account details are protected through secure authentication.
            </p>
          </div>

          <div className="register-login-link">
            Already have an account?
            <Link to="/login"> Sign In</Link>
          </div>
        </div>

        <div className="register-bottom">
          <span>© 2026 AutoConnect</span>
          <span>Connecting Drivers with Better Vehicle Care.</span>
        </div>
      </div>
    </div>
  );
}