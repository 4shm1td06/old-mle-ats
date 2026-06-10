import React, { useState } from "react";
import { useSupabase } from "../contexts/SupabaseContext";

const AlignCandidatesModal = ({ job, onClose, onAligned }) => {
  const { supabase } = useSupabase();
  const [stage, setStage] = useState(1);
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeUrl, setResumeUrl] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [candidateData, setCandidateData] = useState(null);

  // Convert file to Base64 for attachment
  const fileToBase64 = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.onerror = (err) => reject(err);
    });

  const handleResumeUpload = async () => {
    if (!resumeFile) return;
    setUploading(true);

    try {
      const fileName = `resume-${Date.now()}-${resumeFile.name}`;
      const { error: uploadError } = await supabase.storage
        .from("resumes")
        .upload(fileName, resumeFile);

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from("resumes")
        .getPublicUrl(fileName);

      setResumeUrl(publicUrlData.publicUrl);
      setStage(2);
    } catch (err) {
      console.error("Upload error:", err.message);
    } finally {
      setUploading(false);
    }
  };

  const fetchCandidateInfo = async (email) => {
    const { data, error } = await supabase
      .from("candidates")
      .select("*")
      .eq("email", email)
      .single();

    if (error) {
      console.error("Candidate fetch error:", error.message);
    } else {
      setCandidateData(data);
    }
  };

  // AlignCandidatesModal.js — handleConfirm
const handleConfirm = async () => {
  if (!candidateData || !resumeFile) return;

  try {
    // Insert application in Supabase
    const { data: newApp, error: insertError } = await supabase
      .from("applications")
      .insert({
        job_id: job.id,
        candidate_id: candidateData.id,
        resume_url: resumeUrl,
        created_by: job.created_by,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    // Fetch job creator
    const { data: creatorData } = await supabase
      .from("users")
      .select("email, full_name")
      .eq("id", job.created_by)
      .single();

    // Send email using multipart/form-data
    const formData = new FormData();
    formData.append("to", creatorData.email);
    formData.append("subject", `New Candidate for ${job.title}`);
    formData.append(
      "text",
      `Candidate: ${candidateData.first_name} ${candidateData.last_name}`
    );
    formData.append("resume", resumeFile); // attach the file

    const response = await fetch(
      "https://mle-ats-mail.vercel.app/send-email",
      {
        method: "POST",
        body: formData,
      }
    );

    if (!response.ok) throw new Error("Failed to send email");

    onAligned();
    onClose();
  } catch (err) {
    console.error("Error aligning candidate & sending email:", err.message);
  }
};

  return (
    <div className="fixed inset-0 bg-gray-800 bg-opacity-50 flex items-center justify-center">
      <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg p-6 w-[450px]">
        <h2 className="text-xl font-bold mb-4">
          Align Candidate for {job.title}
        </h2>

        {stage === 1 && (
          <>
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => setResumeFile(e.target.files[0])}
              className="mb-4"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={onClose}
                className="bg-gray-400 px-4 py-2 rounded text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleResumeUpload}
                disabled={!resumeFile || uploading}
                className="bg-indigo-600 px-4 py-2 rounded text-white"
              >
                {uploading ? "Uploading..." : "Next"}
              </button>
            </div>
          </>
        )}

        {stage === 2 && (
          <>
            <p className="text-gray-600 mb-2">Resume uploaded successfully.</p>
            <a
              href={resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 underline mb-4 block"
            >
              View Uploaded Resume
            </a>

            {!candidateData && (
              <div>
                <input
                  type="email"
                  placeholder="Enter candidate email"
                  onBlur={(e) => fetchCandidateInfo(e.target.value)}
                  className="border text-black bg-white border-gray-300 dark:border-gray dark:bg-gray-800 dark:text-white p-2 w-full rounded mb-4"
                />
                <p className="text-sm text-gray-500">
                  Enter candidate email to fetch details.
                </p>
              </div>
            )}

            {candidateData && (
              <div className="border p-3 rounded mb-4">
                <p>
                  <strong>Name:</strong> {candidateData.first_name}{" "}
                  {candidateData.last_name}
                </p>
                <p>
                  <strong>Email:</strong> {candidateData.email}
                </p>
                <p>
                  <strong>Phone:</strong> {candidateData.phone}
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setStage(1)}
                className="bg-gray-400 px-4 py-2 rounded text-white"
              >
                Back
              </button>
              <button
                onClick={handleConfirm}
                disabled={!candidateData || !resumeFile}
                className="bg-green-600 px-4 py-2 rounded text-white"
              >
                Confirm & Send Email
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AlignCandidatesModal;
