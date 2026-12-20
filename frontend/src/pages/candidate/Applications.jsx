import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../services/api";
import PageHeader from "../../components/common/PageHeader";

function Applications() {
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/candidate/applications")
      .then((res) => setApps(res.data))
      .catch((err) => {
        console.error(err);
        alert("Applications load nahi hui");
      })
      .finally(() => setLoading(false));
  }, []);

  const statusClass = {
    applied: "bg-indigo-50 text-indigo-700 border-indigo-100",
    shortlisted: "bg-green-50 text-green-700 border-green-100",
    interview: "bg-purple-50 text-purple-700 border-purple-100",
    rejected: "bg-red-50 text-red-700 border-red-100",
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Applications"
        subtitle="Track your application status, AI score and interview feedback."
      />

      {loading ? (
        <div className="p-8 text-center text-gray-500 bg-white border">
          Loading applications...
        </div>
      ) : apps.length === 0 ? (
        <div className="p-8 text-center text-gray-500 bg-white border">
          You have not applied to any jobs yet.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {apps.map((app) => (
            <div key={app.id} className="bg-white border p-5 shadow-sm">
              <div className="flex justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {app.job_title}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {app.company} • {app.location}
                  </p>
                </div>

                <span
                  className={`h-fit px-3 py-1 text-xs border capitalize ${
                    statusClass[app.status] ||
                    "bg-gray-50 text-gray-700 border-gray-100"
                  }`}
                >
                  {app.status}
                </span>
              </div>

              <div className="mt-4">
                <p className="text-xs text-gray-400">Required Skills</p>
                <p className="text-sm text-gray-700">
                  {app.skills || "Not mentioned"}
                </p>
              </div>

              <div className="mt-4">
                <p className="text-xs text-gray-400">ATS Score</p>
                <p className="text-2xl font-bold text-gray-900">
                  {app.ats_score ?? 0}%
                </p>

                <div className="h-2 bg-gray-100 rounded-full mt-2">
                  <div
                    className="h-2 bg-indigo-600 rounded-full"
                    style={{ width: `${app.ats_score ?? 0}%` }}
                  />
                </div>
              </div>

              <p className="text-sm text-gray-600 mt-4">
                {app.ai_summary || "AI feedback pending."}
              </p>

              <p className="text-sm font-medium text-indigo-600 mt-2">
                {app.ai_recommendation || "Pending AI interview"}
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  to="/ai-interview"
                  className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium"
                >
                  Start AI Interview
                </Link>

                <Link
                  to={`/candidate/interview-reports/${app.id}`}
                  className="px-4 py-2 border text-sm font-medium"
                >
                  View Report
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Applications;