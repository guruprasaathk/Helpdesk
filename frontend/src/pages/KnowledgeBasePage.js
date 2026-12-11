import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { knowledgeApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function KnowledgeBasePage() {
  const { user } = useAuth();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [file, setFile] = useState(null);
  const [documentName, setDocumentName] = useState('');
  const [category, setCategory] = useState('Network');
  const [uploading, setUploading] = useState(false);

  const loadDocuments = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await knowledgeApi.list();
      setDocuments(data.documents || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load knowledge base documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a .pdf or .txt guide to upload.');
      return;
    }
    setError('');
    setFeedback('');
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (documentName.trim()) {
        formData.append('documentName', documentName.trim());
      }
      formData.append('category', category);

      await knowledgeApi.upload(formData);
      setFile(null);
      setDocumentName('');
      setFeedback('Document uploaded, chunked, and indexed into the RAG vector store.');
      loadDocuments();
    } catch (err) {
      setError(err.response?.data?.message || 'Document upload/processing failed');
      loadDocuments();
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (doc) => {
    if (!window.confirm(`Delete "${doc.documentName}" and its vector chunks?`)) return;
    setError('');
    setFeedback('');
    try {
      await knowledgeApi.remove(doc._id);
      setDocuments((prev) => prev.filter((d) => d._id !== doc._id));
      setFeedback(`Deleted "${doc.documentName}".`);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to delete document');
    }
  };

  return (
    <Layout title="Knowledge Base Management">
      <div className="space-y-6">
        {feedback && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            {feedback}
          </div>
        )}
        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        {user?.role === 'admin' && (
          <form
            onSubmit={handleUpload}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
          >
            <div>
              <h2 className="text-base font-bold text-navy-900">Upload Troubleshooting Guide</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload PDF or TXT documents. Text is automatically extracted, split into chunks, embedded, and stored for RAG retrieval.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Guide Title (optional)
                </label>
                <input
                  type="text"
                  value={documentName}
                  onChange={(e) => setDocumentName(e.target.value)}
                  placeholder="e.g., VPN Connection Guide"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  {['Network', 'Hardware', 'Software', 'Access & Auth', 'Printer', 'Email', 'General'].map(
                    (c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  File (.pdf or .txt) *
                </label>
                <input
                  type="file"
                  accept=".pdf,.txt"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:font-semibold file:bg-blue-50 file:text-blue-700"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={uploading}
                className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold"
              >
                {uploading ? 'Processing & Indexing...' : 'Upload & Index Guide'}
              </button>
            </div>
          </form>
        )}

        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-base font-bold text-navy-900">Indexed Troubleshooting Guides</h3>
            <span className="text-xs text-slate-500">{documents.length} document(s)</span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-slate-500 text-sm">Loading documents...</div>
          ) : documents.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No knowledge base documents uploaded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Document Name</th>
                    <th className="px-4 py-3 text-left font-semibold">Type</th>
                    <th className="px-4 py-3 text-left font-semibold">Category</th>
                    <th className="px-4 py-3 text-left font-semibold">Status</th>
                    <th className="px-4 py-3 text-left font-semibold">Chunks</th>
                    <th className="px-4 py-3 text-left font-semibold">Uploaded</th>
                    {user?.role === 'admin' && (
                      <th className="px-4 py-3 text-right font-semibold">Action</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {documents.map((doc) => (
                    <tr key={doc._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-navy-900">
                        {doc.documentName}
                        {doc.errorMessage && (
                          <div className="text-xs font-normal text-rose-600">{doc.errorMessage}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 uppercase text-xs font-mono text-slate-600">
                        {doc.fileType}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{doc.category}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            doc.processingStatus === 'completed'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : doc.processingStatus === 'failed'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {doc.processingStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{doc.chunkCount}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {new Date(doc.uploadDate).toLocaleDateString()}
                      </td>
                      {user?.role === 'admin' && (
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(doc)}
                            className="text-xs font-semibold text-rose-600 hover:text-rose-800"
                          >
                            Delete
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
