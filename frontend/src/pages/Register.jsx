
import { useState } from "react";
import { supabase } from "../lib/supabase";

function Register({ onBack }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accountType, setAccountType] = useState("customer");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(event) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            account_type: accountType,
          },
        },
      });

      if (error) throw error;

      if (data.session) {
        setMessage("Account created successfully!");
      } else {
        setMessage(
          "Registration submitted. Check your email for a confirmation link if email verification is enabled."
        );
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-container">
      <form className="auth-card" onSubmit={handleRegister}>
        <button
          type="button"
          className="back-button"
          onClick={onBack}
        >
          ← Back to Marketplace
        </button>

        <h1>Create an Account</h1>
        <p>Join AppliancesEverywhere as a customer or seller.</p>

        <label htmlFor="fullName">Full Name</label>
        <input
          id="fullName"
          type="text"
          required
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
        />

        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />

        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          minLength={6}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        <label htmlFor="accountType">Account Type</label>
        <select
          id="accountType"
          value={accountType}
          onChange={(event) => setAccountType(event.target.value)}
        >
          <option value="customer">Customer</option>
          <option value="seller">Seller</option>
        </select>

        <button type="submit" disabled={loading}>
          {loading ? "Creating account..." : "Register"}
        </button>

        {message && <p role="status">{message}</p>}
      </form>
    </main>
  );
}

export default Register;
