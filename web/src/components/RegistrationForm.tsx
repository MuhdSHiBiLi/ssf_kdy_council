import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import {
  ApiError,
  FormOptionsResponse,
  fetchRegistrationOptions,
  RegistrationRecord,
  submitRegistration,
} from "../api";

interface Props {
  token: string;
  onSubmitted: (registration: RegistrationRecord) => void;
  onSessionExpired?: () => void;
}

function formatSectorTitle(raw: string) {
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase() + " Sector";
}

export default function RegistrationForm({
  token,
  onSubmitted,
  onSessionExpired,
}: Props) {
  const [options, setOptions] = useState<FormOptionsResponse | null>(null);
  const [loadingOptions, setLoadingOptions] = useState(true);

  const [committeeType, setCommitteeType] = useState<"DIVISION" | "SECTOR">(
    "SECTOR"
  );
  const [sectorName, setSectorName] = useState("");
  const [sectorPickerOpen, setSectorPickerOpen] = useState(true);

  const [position, setPosition] = useState("");
  const [department, setDepartment] = useState("");
  const [secretariatOpen, setSecretariatOpen] = useState(false);

  const [dob, setDob] = useState("");
  const [unitName, setUnitName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRegistrationOptions(token)
      .then((res) => setOptions(res.options))
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          onSessionExpired?.();
          return;
        }
        setError(
          err instanceof Error ? err.message : "Failed to load form options."
        );
      })
      .finally(() => setLoadingOptions(false));
  }, [token, onSessionExpired]);

  const handleCommitteeSwitch = (type: "DIVISION" | "SECTOR") => {
    setCommitteeType(type);
    setPosition("");
    setDepartment("");
    setSecretariatOpen(false);
    setError(null);
    if (type === "DIVISION") {
      setSectorName("");
    } else {
      setSectorPickerOpen(!sectorName);
    }
  };

  const handleSectorSelect = (sec: string) => {
    setSectorName(sec);
    setSectorPickerOpen(false);
    setPosition("");
    setDepartment("");
    setSecretariatOpen(false);
  };

  const handlePositionChange = (pos: string) => {
    setPosition(pos);
    setDepartment("");
    if (pos === "Secretariat") {
      setSecretariatOpen(true);
    } else {
      setSecretariatOpen(false);
    }
  };

  // Auto-collapse Secretariat dropdown if user moves down to DOB / Unit without selecting
  const handleLowerFieldFocus = () => {
    if (position === "Secretariat" && secretariatOpen) {
      setSecretariatOpen(false);
    }
  };

  const handleDobChange = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 8);
    let formatted = digits;
    if (digits.length > 4) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    } else if (digits.length > 2) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    setDob(formatted);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (committeeType === "SECTOR" && !sectorName) {
      setError("Please select your Sector.");
      return;
    }
    if (!position) {
      setError("Please select your Position.");
      return;
    }
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dob)) {
      setError("Please enter Date of Birth in DD/MM/YYYY format.");
      return;
    }
    if (unitName.trim().length < 2) {
      setError("Please enter your Unit Name.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitRegistration(token, {
        committeeType,
        sectorName: committeeType === "SECTOR" ? sectorName : undefined,
        position,
        department:
          position === "Secretariat" && department ? department : undefined,
        dob,
        unitName: unitName.trim(),
      });
      onSubmitted(res.registration);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.();
        return;
      }
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingOptions) {
    return (
      <div className="py-10 flex items-center justify-center gap-2 text-sm text-ink-muted">
        <Loader2 className="w-4 h-4 animate-spin text-emerald-brand" />
        <span>Loading registration form...</span>
      </div>
    );
  }

  const availablePositions =
    committeeType === "DIVISION"
      ? options?.division.positions || []
      : sectorName
        ? options?.sectors[sectorName]?.positions || []
        : [];

  const availableDepartments =
    committeeType === "DIVISION"
      ? options?.division.secretariatDepartments || []
      : sectorName
        ? options?.sectors[sectorName]?.secretariatDepartments || []
        : [];

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <h3 className="font-display text-lg font-bold text-ink">
          Council Registration Details
        </h3>
        <p className="text-xs text-ink-muted mt-0.5">
          Choose either Division Committee or Sector Committee.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Mutually Exclusive Committee Type */}
      <div>
        <label className="block text-sm font-medium text-ink mb-2">
          Committee Level
        </label>
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-canvas border border-line">
          <button
            type="button"
            onClick={() => handleCommitteeSwitch("DIVISION")}
            className={`py-2 px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${committeeType === "DIVISION"
              ? "bg-emerald-brand text-white"
              : "text-ink-muted hover:text-ink"
              }`}
          >
            Division
          </button>
          <button
            type="button"
            onClick={() => handleCommitteeSwitch("SECTOR")}
            className={`py-2 px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${committeeType === "SECTOR"
              ? "bg-emerald-brand text-white"
              : "text-ink-muted hover:text-ink"
              }`}
          >
            Sector
          </button>
        </div>
      </div>

      {/* Sector Selector (only when Sector is active) */}
      {committeeType === "SECTOR" && (
        <div>
          {sectorName && !sectorPickerOpen ? (
            <button
              type="button"
              onClick={() => setSectorPickerOpen(true)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-emerald-brand/40 bg-emerald-brand/5 text-sm font-semibold text-emerald-brand cursor-pointer"
            >
              <span>{formatSectorTitle(sectorName)}</span>
              <ChevronDown className="w-4 h-4" />
            </button>
          ) : (
            <div>
              <label
                htmlFor="sector-select"
                className="block text-sm font-medium text-ink mb-1.5"
              >
                Select Sector
              </label>
              <select
                id="sector-select"
                value={sectorName}
                onChange={(e) => handleSectorSelect(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-canvas/50 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-emerald-brand/30 focus:border-emerald-brand"
              >
                <option value="">-- Choose Sector --</option>
                {(options?.sectorsList || []).map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Position Dropdown */}
      {(committeeType === "DIVISION" || sectorName) && (
        <div>
          <label
            htmlFor="position-select"
            className="block text-sm font-medium text-ink mb-1.5"
          >
            {committeeType === "DIVISION"
              ? "Division Position"
              : `${formatSectorTitle(sectorName)} Position`}
          </label>
          <select
            id="position-select"
            value={position}
            onChange={(e) => handlePositionChange(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-canvas/50 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-emerald-brand/30 focus:border-emerald-brand"
          >
            <option value="">-- Select Position --</option>
            {availablePositions.map((pos) => (
              <option key={pos} value={pos}>
                {pos}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Conditional Secretariat Secretaries List */}
      {position === "Secretariat" && availableDepartments.length > 0 && (
        <div className="rounded-xl border border-line bg-canvas/40 p-3.5 space-y-2.5">
          <button
            type="button"
            onClick={() => setSecretariatOpen((prev) => !prev)}
            className="w-full flex items-center justify-between text-xs font-semibold text-ink cursor-pointer"
          >
            <span>
              {department
                ? department
                : secretariatOpen
                  ? committeeType === "DIVISION"
                    ? "Division Secretaries (Optional)"
                    : `${formatSectorTitle(sectorName)} Secretaries (Optional)`
                  : "Secretariat Member"}
            </span>
            {secretariatOpen ? (
              <ChevronUp className="w-4 h-4 text-emerald-brand" />
            ) : (
              <ChevronDown className="w-4 h-4 text-ink-muted" />
            )}
          </button>

          {secretariatOpen && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setDepartment("");
                  setSecretariatOpen(false);
                }}
                className={`px-3 py-2 rounded-lg border text-left text-xs font-medium transition-colors cursor-pointer ${department === ""
                  ? "bg-emerald-brand text-white border-emerald-brand"
                  : "bg-surface text-ink-muted border-line hover:border-emerald-brand/40 hover:text-ink"
                  }`}
              >
                Secretariat Member
              </button>
              {availableDepartments.map((dept) => {
                const selected = department === dept;
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => {
                      setDepartment(dept);
                      setSecretariatOpen(false);
                    }}
                    className={`px-3 py-2 rounded-lg border text-left text-xs font-medium transition-colors cursor-pointer ${selected
                      ? "bg-emerald-brand text-white border-emerald-brand"
                      : "bg-surface text-ink border-line hover:border-emerald-brand/40"
                      }`}
                  >
                    {dept}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Conditional Independent Executive Notice */}
      {committeeType === "DIVISION" &&
        (position === "Independent Executive Member" ||
          position === "Independent Executive") && (
          <div className="p-3.5 rounded-xl border border-gold-accent/40 bg-gold-accent/10 text-xs text-ink leading-relaxed">
            <p className="font-semibold mb-0.5">
              Independent Executive Selection
            </p>
            <p className="text-ink-muted">
              Select only Independent Executive members here. Do not include
              Sector Old General Secretaries or Presidents.
            </p>
          </div>
        )}

      {/* Date of Birth & Unit Name */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="dob"
            className="block text-sm font-medium text-ink mb-1.5"
          >
            Date of Birth (DD/MM/YYYY)
          </label>
          <input
            id="dob"
            type="text"
            inputMode="numeric"
            maxLength={10}
            required
            value={dob}
            onFocus={handleLowerFieldFocus}
            onChange={(e) => handleDobChange(e.target.value)}
            placeholder="DD/MM/YYYY"
            className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-canvas/50 font-mono text-sm text-ink focus:outline-none focus:ring-2 focus:ring-emerald-brand/30 focus:border-emerald-brand"
          />
        </div>

        <div>
          <label
            htmlFor="unit-name"
            className="block text-sm font-medium text-ink mb-1.5"
          >
            Unit Name
          </label>
          <input
            id="unit-name"
            type="text"
            required
            value={unitName}
            onFocus={handleLowerFieldFocus}
            onChange={(e) => setUnitName(e.target.value.toUpperCase())}
            placeholder="Enter unit name"
            className="w-full px-3.5 py-2.5 rounded-xl border border-line bg-canvas/50 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-emerald-brand/30 focus:border-emerald-brand"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-2.5 px-4 rounded-xl bg-emerald-brand hover:bg-emerald-hover disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
        <span>Submit registration</span>
      </button>
    </form>
  );
}
