import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../api/axios";

const formatFileSize = (bytes) => {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "Unknown size";
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const WorkerTaskUpdate = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [image, setImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!image) {
      setPreviewUrl("");
      return undefined;
    }

    const objectUrl = URL.createObjectURL(image);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [image]);

  const handleImageChange = (event) => {
    const selectedFile = event.target.files?.[0] || null;
    setImage(selectedFile);
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!image) {
      setFormError("Upload a clear proof image before resolving this task.");
      return;
    }

    setLoading(true);
    setFormError("");

    const formData = new FormData();
    formData.append("status", "RESOLVED");
    formData.append("resolved_image", image);

    try {
      await api.patch(`/issues/${id}/`, formData);

      alert("Task marked as resolved successfully.");
      navigate("/worker/dashboard");
    } catch (err) {
      console.error("Django exact error:", err.response?.data);
      setFormError("We couldn't submit the update. Please check the image and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-100 text-slate-900">
      <div className="absolute inset-x-0 top-0 -z-10 h-[24rem] bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.18),_transparent_35%),radial-gradient(circle_at_top_right,_rgba(16,185,129,0.16),_transparent_28%)]" />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigate("/worker/dashboard")}
          className="inline-flex items-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-400 hover:bg-slate-50"
        >
          Back to tasks
        </button>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/70 sm:p-8">
            <div className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
              Resolution update
            </div>

            <h1 className="mt-4 text-3xl font-black tracking-[-0.04em] text-slate-950 sm:text-4xl">
              Complete task #{id}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
              Upload a clear after-work photo so the issue can be verified and marked as resolved.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-6">
              <div className="rounded-[1.75rem] border border-slate-200 bg-slate-50/80 p-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <label htmlFor="resolved-image" className="text-base font-semibold text-slate-900">
                      Proof image
                    </label>
                    <p className="mt-1 text-sm text-slate-500">
                      Use a recent photo with the cleaned or repaired area clearly visible.
                    </p>
                  </div>
                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                    JPG, PNG, or HEIC
                  </span>
                </div>

                <div className="mt-5 rounded-[1.5rem] border-2 border-dashed border-slate-300 bg-white p-5 transition focus-within:border-slate-500">
                  <input
                    id="resolved-image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-slate-900 file:px-4 file:py-3 file:text-sm file:font-semibold file:text-white hover:file:bg-slate-800"
                  />

                  <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                    <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Selected file</div>
                    <p className="mt-2 text-sm font-medium text-slate-900">
                      {image ? image.name : "No image selected yet"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {image ? `${image.type || "Image file"} • ${formatFileSize(image.size)}` : "Choose one image before submitting the update."}
                    </p>
                  </div>
                </div>
              </div>

              {formError ? (
                <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                  {formError}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center rounded-2xl bg-emerald-600 px-6 py-4 text-base font-semibold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300"
              >
                {loading ? "Uploading proof..." : "Mark task as resolved"}
              </button>
            </form>
          </section>

          <aside className="space-y-6">
            <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/70">
              <h2 className="text-lg font-bold text-slate-950">Preview</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Check the selected image before you submit. A clear preview helps avoid accidental uploads.
              </p>

              <div className="mt-5 overflow-hidden rounded-[1.75rem] border border-slate-200 bg-slate-50">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Selected proof preview"
                    className="h-72 w-full object-cover sm:h-80"
                  />
                ) : (
                  <div className="flex h-72 items-center justify-center px-6 text-center text-sm leading-6 text-slate-500 sm:h-80">
                    Your selected proof image will appear here.
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-[2rem] border border-slate-200 bg-slate-950 p-6 text-slate-100 shadow-xl shadow-slate-300/30">
              <h2 className="text-lg font-bold">Submission checklist</h2>
              <div className="mt-5 space-y-4 text-sm leading-6 text-slate-300">
                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                  Capture the exact issue area after the repair, cleanup, or field visit is finished.
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                  Make sure the image is bright, steady, and easy for supervisors to verify.
                </div>
                <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4">
                  Submit only one final proof image on this screen. Reopen the task if you need to change it later.
                </div>
              </div>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default WorkerTaskUpdate;
