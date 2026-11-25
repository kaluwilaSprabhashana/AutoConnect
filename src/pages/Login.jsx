import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CarFront,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  ArrowLeft
} from "lucide-react";
import {
  signInWithEmailAndPassword,
  signOut
} from "firebase/auth";


import {
  doc,
  getDoc
} from "firebase/firestore";

import { auth, db } from "../firebase/config";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
      e.preventDefault();
      setError("");
      setLoading(true);

      try {
        const userCredential = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );

        const user = userCredential.user;
        const userDoc = await getDoc(doc(db, "users", user.uid));

        if (!userDoc.exists()) {
          await signOut(auth);
          setError("User information could not be found.");
          return;
        }

        const userData = userDoc.data();

        // Block disabled accounts
        if (userData.accountStatus === "disabled") {
          await signOut(auth);
          setError("Your account has been disabled. Please contact an administrator.");
          return;
        }

        // Redirect based on role
        if (userData.role === "owner") {
          navigate("/owner-dashboard");
        } else if (userData.role === "mechanic") {
          navigate("/mechanic-dashboard");
        } else if (userData.role === "admin") {
          navigate("/admin-dashboard");
        } else if (userData.role === "company" || userData.role === "station") {
          navigate("/station-dashboard");
        } else {
          await signOut(auth);
          setError("Your account role is not recognized.");
        }
      } catch (err) {
        console.error("Login error:", err);
        if (
          err.code === "auth/invalid-credential" ||
          err.code === "auth/user-not-found" ||
          err.code === "auth/wrong-password"
        ) {
          setError("Invalid email or password. Please try again.");
        } else if (err.code === "auth/too-many-requests") {
          setError("Too many failed attempts. Please try again later.");
        } else {
          setError("Unable to sign in right now. Please try again.");
        }
      } finally {
        setLoading(false);
      }
    };

  return (
    <div className="login-page">

      {/* Left Image Section */}
      <div className="login-visual">
        <div className="login-visual-overlay"></div>

        <Link to="/" className="login-back-home">
          <ArrowLeft size={17} /> Back to Home
        </Link>

        <div className="login-visual-content">
          <span className="login-visual-label">
            <span className="login-status-dot"></span>
            THE SMARTER WAY TO MANAGE YOUR VEHICLE
          </span>

          <h1>
            Drive With<br />
            <span>Confidence.</span>
          </h1>

          <p>
            Your vehicle care journey starts here.
            Access trusted services, manage bookings
            and stay connected wherever you go.
          </p>

          <div className="login-visual-footer">
            <ShieldCheck size={20} />
            <span>One platform. Complete vehicle care.</span>
          </div>
        </div>

        <span className="login-image-caption">
          AUTOCONNECT / VEHICLE CARE REDEFINED
        </span>
      </div>

      {/* Right Login Section */}
      <div className="login-form-section">

        <div className="login-form-top">
          <Link to="/" className="login-brand">
            <span className="login-brand-icon">
              <CarFront size={24} />
            </span>
            <span>
              Auto<span>Connect</span>
            </span>
          </Link>

          <span className="login-top-text">
            New to AutoConnect?
            <Link to="/register"> Create Account</Link>
          </span>
        </div>

        <div className="login-form-container">

          <div className="login-heading">
            <span className="login-small-label">WELCOME BACK</span>
            <h2>Sign In</h2>
            <p>
              Enter your account details to continue
              to your AutoConnect workspace.
            </p>
          </div>

          <form onSubmit={handleLogin} className="login-form">

            <div className="login-input-group">
              <label htmlFor="login-email">Email Address</label>

              <div className="login-input-wrapper">
                <Mail size={19} />
                <input
                  id="login-email"
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="login-input-group">
              <label htmlFor="login-password">Password</label>

              <div className="login-input-wrapper">
                <LockKeyhole size={19} />

                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="login-error">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="login-submit-btn"
              disabled={loading}
            >
              {loading ? "Signing In..." : "Sign In to Account"}
              {!loading && <ArrowRight size={18} />}
            </button>

          </form>

          <div className="login-divider">
            <span>SECURE ACCOUNT ACCESS</span>
          </div>

          <div className="login-security-note">
            <ShieldCheck size={18} />
            <p>
              Your account information is protected
              through secure authentication.
            </p>
          </div>

          <div className="login-register-link">
            Don't have an account?
            <Link to="/register"> Register Now</Link>
          </div>

        </div>

        <div className="login-bottom">
          <span>© 2026 AutoConnect</span>
          <span>Connecting Drivers with Better Vehicle Care.</span>
        </div>

      </div>
    </div>
  );
}

export default Login;