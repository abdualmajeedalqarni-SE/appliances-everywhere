
import { useState } from "react";
import { supabase } from "../lib/supabase";

function CreateStore({ onCreated, onCancel }) {
  const [legalName, setLegalName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [storeName, setStoreName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;
      if (!userData.user) throw new Error("Please log in first.");

      const ownerId = userData.user.id;

      // Generate a unique store slug.
      const slug =
        storeName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") +
        "-" +
        crypto.randomUUID().slice(0, 8);

      // Create the business.
      const { data: business, error: businessError } =
        await supabase
          .from("businesses")
          .insert({
            owner_id: ownerId,
            legal_name: legalName.trim(),
            registration_number:
              registrationNumber.trim() || null,
          })
          .select("id")
          .single();

      if (businessError) throw businessError;

      // Create the store linked to the business.
      const { data: store, error: storeError } =
        await supabase
          .from("stores")
          .insert({
            business_id: business.id,
            name: storeName.trim(),
            slug,
            description: description.trim() || null,
          })
          .select("id, name")
          .single();

      if (storeError) {
        throw new Error(
          `Business created, but store creation failed: ${storeError.message}. ` +
          "Please contact support before trying again."
        );
      }

      onCreated(store);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="create-store">
      <h2>Register Your Appliance Store</h2>
      <p>Enter your business and store information below.</p>

      <form onSubmit={handleSubmit}>
        <label htmlFor="legalName">Legal Business Name</label>
        <input
          id="legalName"
          required
          value={legalName}
          onChange={(e) => setLegalName(e.target.value)}
        />

        <label htmlFor="registrationNumber">
          Commercial Registration Number (Optional)
        </label>
        <input
          id="registrationNumber"
          value={registrationNumber}
          onChange={(e) => setRegistrationNumber(e.target.value)}
        />

        <label htmlFor="storeName">Store Name</label>
        <input
          id="storeName"
          required
          value={storeName}
          onChange={(e) => setStoreName(e.target.value)}
        />

        <label htmlFor="description">Store Description</label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
        />

        {error && <p className="error" role="alert">{error}</p>}

        <div className="form-actions">
          <button type="submit" disabled={loading}>
            {loading ? "Creating Store..." : "Create Store"}
          </button>
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}

export default CreateStore;
