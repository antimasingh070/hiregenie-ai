import { useEffect, useState } from "react";
import api from "../services/api";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Phone,
  Shield,
  User,
  Edit3,
  FileText,
  CheckCircle,
  Briefcase,
} from "lucide-react";

function Profile() {
  const [profile, setProfile] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get("/user/me")
      .then((res) => setProfile(res.data))
      .catch(() => alert("Failed to load profile"));
  }, []);

  if (!profile) {
    return <div className="p-6 text-gray-500">Loading profile...</div>;
  }

  const fullName =
    profile.name ||
    `${profile.first_name || ""} ${profile.last_name || ""}`.trim() ||
    "User";

  const role = profile.role;

  return (
    <div className="space-y-6">
      <div className="relative bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-700 p-6 text-white shadow-xl">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white text-indigo-700 flex items-center justify-center text-2xl font-bold rounded-full">
              {fullName?.[0]?.toUpperCase()}
            </div>

            <div>
              <h1 className="text-2xl font-bold">{fullName}</h1>
              <p className="text-indigo-100 text-sm capitalize">
                {role} profile
              </p>
            </div>
          </div>

          <button
            onClick={() => navigate("/profile/edit")}
            className="bg-white text-black px-4 py-2 flex items-center gap-2 font-semibold w-fit"
          >
            <Edit3 size={16} /> Edit Profile
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white border p-6">
          <h2 className="font-semibold mb-4">Personal Information</h2>

          <div className="grid md:grid-cols-2 gap-4">
            <Info icon={User} label="Full Name" value={fullName} />
            <Info icon={Shield} label="Role" value={role} />
            <Info icon={Mail} label="Email" value={profile.email} />
            <Info icon={Phone} label="Phone" value={profile.phone || "Not added"} />
          </div>
        </div>

        <div className="bg-white border p-6">
          <h2 className="font-semibold mb-4">Account</h2>

          <Row label="Status" value={profile.is_active ? "Active" : "Inactive"} />
          <Row label="Role" value={role} />
          <Row label="Security" value="JWT Enabled" />

          {role === "admin" && (
            <>
              <Row label="Access" value="Admin Panel" />
              <Row label="User Management" value="Enabled" />
            </>
          )}

          {role === "recruiter" && (
            <>
              <Row label="Hiring Access" value="Enabled" />
              <Row label="Can Create Jobs" value="Yes" />
            </>
          )}

          {role === "candidate" && (
            <>
              <Row
                label="Resume"
                value={profile.resume_filename ? "Uploaded" : "Not Uploaded"}
              />
            </>
          )}
        </div>
      </div>

      {role === "candidate" && (
        <div className="bg-white border p-6">
          <div className="flex items-center gap-2 mb-4">
            <FileText size={18} className="text-indigo-600" />
            <h2 className="font-semibold">Resume</h2>
          </div>

          {profile.resume_filename ? (
            <div className="flex items-center gap-3 bg-green-50 border border-green-100 p-4">
              <CheckCircle size={18} className="text-green-600" />
              <div>
                <p className="font-medium text-green-800">
                  {profile.resume_filename}
                </p>
                <p className="text-sm text-green-600">
                  This resume will be used while applying to jobs.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-amber-50 border border-amber-100 p-4 text-sm text-amber-700">
              Resume not uploaded yet. Please upload resume from Edit Profile.
            </div>
          )}
        </div>
      )}

      {role === "recruiter" && (
        <div className="bg-white border p-6">
          <div className="flex items-center gap-2 mb-4">
            <Briefcase size={18} className="text-indigo-600" />
            <h2 className="font-semibold">Recruiter Access</h2>
          </div>

          <p className="text-sm text-gray-600">
            You can create jobs, review applications, view AI screening reports,
            and update candidate status.
          </p>
        </div>
      )}

      {role === "admin" && (
        <div className="bg-white border p-6">
          <h2 className="font-semibold mb-2">Admin Access</h2>
          <p className="text-sm text-gray-600">
            You can manage users, jobs, applications, and platform-level data.
          </p>
        </div>
      )}
    </div>
  );
}

function Info({ icon: Icon, label, value }) {
  return (
    <div className="bg-gray-50 p-4 border">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Icon size={16} /> {label}
      </div>
      <p className="font-medium mt-1 break-words">{value || "Not added"}</p>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between border-b py-2 text-sm gap-4">
      <span className="text-gray-500">{label}</span>
      <span className="font-semibold text-right">{value}</span>
    </div>
  );
}

export default Profile;