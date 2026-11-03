
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CarFront,
  Wrench,
  ShieldCheck,
  MapPin,
  Clock3,
  Search,
  LifeBuoy,
  CalendarCheck
} from "lucide-react";
import "./Home.css";

function Home() {
  return (
    <div className="home-page">

      {/* Navigation */}
      <nav className="home-navbar">
        <Link to="/" className="home-brand">
          <span className="home-brand-icon">
            <CarFront size={25} />
          </span>
          <span>Auto<span className="brand-highlight">Connect</span></span>
        </Link>

        <div className="home-nav-links">
          <a href="#home">Home</a>
          <a href="#services">Services</a>
          <a href="#about">About Us</a>
          <a href="#contact">Contact</a>
        </div>

        <div className="home-nav-actions">
          <Link to="/login" className="nav-login">Login</Link>
          <Link to="/register" className="nav-register">
            Get Started <ArrowRight size={16} />
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="home-hero" id="home">
        <div className="hero-overlay"></div>

        <div className="hero-content">
          <span className="hero-tag">
            <span className="hero-dot"></span>
            YOUR COMPLETE VEHICLE CARE PLATFORM
          </span>

          <h1>
            Your Journey.<br />
            Our <span>Responsibility.</span>
          </h1>

          <p>
            Find trusted mechanics, book vehicle services and get
            roadside assistance whenever you need it.
            Everything your vehicle needs, in one place.
          </p>

          <div className="hero-buttons">
            <Link to="/services" className="hero-primary-btn">
              Explore Services <ArrowRight size={18} />
            </Link>

            <Link to="/login" className="hero-emergency-btn">
              <LifeBuoy size={18} /> Emergency Help
            </Link>
          </div>

          <div className="hero-trust">
            <div><ShieldCheck size={18} /> Trusted Service Providers</div>
            <div><Clock3 size={18} /> Convenient Bookings</div>
            <div><MapPin size={18} /> Location-Based Assistance</div>
          </div>
        </div>

        <div className="hero-bottom-label">
          <span>01</span> / VEHICLE CARE REDEFINED
        </div>
      </section>

      {/* Features */}
      <section className="home-features" id="services">
        <div className="section-heading">
          <span className="section-label">WHAT WE OFFER</span>
          <h2>Everything Your Vehicle Needs</h2>
          <p>
            Simple and reliable solutions to make vehicle management easier.
          </p>
        </div>

        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon"><CarFront size={25} /></div>
            <h3>Vehicle Management</h3>
            <p>
              Keep your vehicle details and service history organized
              in one place.
            </p>
            <Link to="/vehicles">Explore <ArrowRight size={16} /></Link>
          </div>

          <div className="feature-card">
            <div className="feature-icon"><CalendarCheck size={25} /></div>
            <h3>Service Bookings</h3>
            <p>
              Find suitable service providers and book appointments
              with ease.
            </p>
            <Link to="/services">Explore <ArrowRight size={16} /></Link>
          </div>

          <div className="feature-card">
            <div className="feature-icon"><LifeBuoy size={25} /></div>
            <h3>Emergency Assistance</h3>
            <p>
              Request roadside assistance when unexpected vehicle
              problems occur.
            </p>
            <Link to="/emergency">Get Help <ArrowRight size={16} /></Link>
          </div>

          <div className="feature-card">
            <div className="feature-icon"><Wrench size={25} /></div>
            <h3>Find Mechanics</h3>
            <p>
              Connect with mechanics and vehicle service providers
              for your requirements.
            </p>
            <Link to="/services">Find Services <ArrowRight size={16} /></Link>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="home-about" id="about">
        <div className="about-content">
          <span className="section-label">WHY AUTOCONNECT?</span>
          <h2>Better Vehicle Care Starts Here.</h2>
          <p>
            AutoConnect brings vehicle owners and service providers
            together through one convenient platform. From regular
            maintenance to unexpected breakdowns, we help make
            vehicle care easier to manage.
          </p>
          <Link to="/register" className="about-btn">
            Join AutoConnect <ArrowRight size={17} />
          </Link>
        </div>

        <div className="about-visual">
          <div className="about-visual-icon">
            <CarFront size={75} />
          </div>
          <span>SMARTER VEHICLE MANAGEMENT</span>
        </div>
      </section>

      {/* CTA */}
      <section className="home-cta" id="contact">
        <div>
          <span className="section-label">GET STARTED TODAY</span>
          <h2>Your Vehicle Deserves Better Care.</h2>
          <p>Join AutoConnect and make vehicle management easier.</p>
        </div>
        <Link to="/register" className="hero-primary-btn">
          Create Account <ArrowRight size={18} />
        </Link>
      </section>

      {/* Footer */}
      <footer className="home-footer">
        <Link to="/" className="home-brand">
          <span className="home-brand-icon"><CarFront size={22} /></span>
          <span>Auto<span className="brand-highlight">Connect</span></span>
        </Link>

        <p>Connecting Drivers with Better Vehicle Care.</p>
        <span>© 2026 AutoConnect. All rights reserved.</span>
      </footer>

    </div>
  );
}

export default Home;
