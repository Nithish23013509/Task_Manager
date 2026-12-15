import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
} from "lucide-react";
import { useAuth } from "../context/useAuth";
import Brand from "../components/Brand";
import ThemeToggle from "../components/ThemeToggle";

export default function AuthPage({ signup = false }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [visible, show] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const mode = signup ? "register" : "login";
  async function submit(event) {
    event.preventDefault();
    const { name, email, password } = Object.fromEntries(
      new FormData(event.currentTarget),
    );
    setPending(true);
    setError("");
    try {
      if (signup) await register(name.trim(), email.trim(), password);
      else await login(email.trim(), password);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.error ||
          (err.response
            ? "Check your details and try again."
            : "Unable to connect. Please try again."),
      );
      setPending(false);
    }
  }
  return (
    <main className="auth">
      <section className="signin">
        <div className="signin-top">
          <Brand />
          <ThemeToggle />
        </div>
        <form onSubmit={submit}>
          <h1>{signup ? "Create your account" : "Welcome back"}</h1>
          <p>
            {signup
              ? "Start organizing your tasks in Kanban."
              : "Sign in to your Kanban workspace."}
          </p>
          {signup && (
            <label>
              Full name
              <span className="field">
                <UserRound />
                <input
                  required
                  pattern=".*\S.*"
                  id="register-name"
                  name="name"
                  autoComplete="name"
                  placeholder="Your full name"
                />
              </span>
            </label>
          )}
          <label>
            Email address
            <span className="field">
              <Mail />
              <input
                required
                id={mode + "-email"}
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
              />
            </span>
          </label>
          <label htmlFor={mode + "-password"}>Password</label>
          <div className="field">
            <LockKeyhole />
            <input
              required
              id={mode + "-password"}
              type={visible ? "text" : "password"}
              autoComplete={signup ? "new-password" : "current-password"}
              name="password"
              placeholder={signup ? "Create a password" : "Enter your password"}
            />
            <button
              type="button"
              className="icon"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => show(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {error && <div role="alert">{error}</div>}
          <button className="primary" disabled={pending} id={mode + "-submit"}>
            {pending ? "Please wait…" : signup ? "Create account" : "Sign in"}
            <ArrowRight />
          </button>
          <footer>
            {signup ? "Already have an account?" : "Don’t have an account?"}{" "}
            <Link to={signup ? "/login" : "/register"}>
              {signup ? "Sign in" : "Create account"}
            </Link>
          </footer>
        </form>
      </section>
      <aside>
        <img src="/stride.svg" alt="" />
        <h2>
          From to-do to <em>done.</em>
        </h2>
        <p>
          Plan your work, track progress, and keep
          <br /> every task in one place.
        </p>
      </aside>
    </main>
  );
}
