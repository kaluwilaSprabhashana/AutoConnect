import { useState } from "react";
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
  Phone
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
    defaultRole: "owner", // change to "mechanic" if you want this button for mechanic signups
  },
  default: {
    label: "CREATE YOUR ACCOUNT",
    title: "Get Started",
    subtitle: "Fill in your details to join AutoConnect.",
    defaultRole: "owner",
  },
};

function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const from = searchParams.get("from");
  const pageContent = REGISTER_CONTENT[from] || REGISTER_CONTENT.default;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("pageContent.defaultRole");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      const user = userCredential.user;

      await setDoc(doc(db, "users", user.uid), {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role: role,
        createdAt: serverTimestamp()
      });

      // Force the user to sign out immediately after creating the account
      await signOut(auth);

      // Redirect them to the login page
      alert("Account created successfully! Please sign in.");
      navigate("/login");

    } catch (err) {
      if (err.code === "auth/email-already-in-use") {
        setError("This email is already registered.");
      } else if (err.code === "auth/invalid-email") {
        setError("Please enter a valid email address.");
      } else if (err.code === "auth/weak-password") {
        setError("Please choose a stronger password.");
      } else {
        setError("Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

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
            Your Vehicle.<br />
            Your <span>Control.</span>
          </h1>

          <p>
            Create your account and experience a smarter
            way to manage vehicle services, connect with
            mechanics and get roadside assistance.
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
            <span className="register-small-label">
              {pageContent.label}
            </span>

            <h2>{pageContent.title}</h2>

            <p>{pageContent.subtitle}</p>
          </div>

          <form onSubmit={handleRegister} className="register-form">

            {/* Full Name */}
            <div className="register-input-group">
              <label htmlFor="register-name">Full Name</label>

              <div className="register-input-wrapper">
                <User size={19} />

                <input
                  id="register-name"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Email */}
            <div className="register-input-group">
              <label htmlFor="register-email">Email Address</label>

              <div className="register-input-wrapper">
                <Mail size={19} />

                <input
                  id="register-email"
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Phone */}
            <div className="register-input-group">
              <label htmlFor="register-phone">Phone Number</label>

              <div className="register-input-wrapper">
                <Phone size={19} />

                <input
                  id="register-phone"
                  type="tel"
                  placeholder="Enter your phone number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* Account Role */}
            <div className="register-input-group">
              <label htmlFor="register-role">Account Type</label>

              <select
                id="register-role"
                className="register-select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                required
              >
                <option value="owner">Vehicle Owner</option>
                <option value="mechanic">Individual Mechanic</option>
                <option value="company">Service Company</option>
              </select>
            </div>

            {/* Password */}
            <div className="register-input-group">
              <label htmlFor="register-password">Password</label>

              <div className="register-input-wrapper">
                <LockKeyhole size={19} />

                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />

                <button
                  type="button"
                  className="register-password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="register-input-group">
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
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                />

                <button
                  type="button"
                  className="register-password-toggle"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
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
            </div>

            {error && (
              <div className="register-error">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="register-submit-btn"
              disabled={loading}
            >
              {loading ? "Creating Account..." : "Create Account"}
              {!loading && <ArrowRight size={18} />}
            </button>

          </form>

          <div className="register-security-note">
            <ShieldCheck size={18} />
            <p>
              Your account details are protected through
              secure authentication.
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

export default Register;