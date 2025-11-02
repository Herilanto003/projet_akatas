import { useEffect, useState } from 'react';
import { usersAPI, messagesAPI } from '../../services/api';

export default function ContactAdminModal({ open, onClose }) {
  const [me, setMe] = useState(null);
  const [contenu, setContenu] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    (async () => {
      try {
        const profile = await usersAPI.getProfile();
        setMe(profile?.data || profile);
      } catch {
        // ignore
      }
    })();
  }, [open]);

  async function submit() {
    const text = contenu.trim();
    if (!text || sending) return;
    setSending(true);
    setError('');
    try {
      // destType ADMIN, broadcast to admin pool (no adminId)
      await messagesAPI.create({ contenu: text, destType: 'ADMIN' });
      setSent(true);
      setContenu('');
      setTimeout(() => {
        setSent(false);
        onClose && onClose();
      }, 800);
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || 'Erreur lors de l\'envoi');
    } finally {
      setSending(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="p-4 bg-gradient-to-r from-indigo-500 to-blue-600 text-white">
          <h3 className="text-lg font-semibold">Contacter l\'administration</h3>
          <p className="text-white/80 text-sm">Votre message sera envoyé à l\'équipe admin</p>
        </div>

        <div className="p-4 space-y-3">
          <textarea
            rows="5"
            className="w-full border-2 border-slate-200 rounded-xl p-3 focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-400"
            placeholder="Écrivez votre message..."
            value={contenu}
            onChange={(e) => setContenu(e.target.value)}
          />
          {error && <div className="text-sm text-red-600">{error}</div>}
          {sent && <div className="text-sm text-green-600">Message envoyé ✅</div>}
        </div>

        <div className="p-4 flex items-center justify-end gap-3 bg-slate-50 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-white"
            disabled={sending}
          >
            Annuler
          </button>
          <button
            onClick={submit}
            className={`px-5 py-2 rounded-lg text-white font-medium ${contenu.trim() && !sending ? 'bg-blue-600 hover:bg-blue-700' : 'bg-slate-300 cursor-not-allowed'}`}
            disabled={!contenu.trim() || sending}
          >
            {sending ? 'Envoi...' : 'Envoyer'}
          </button>
        </div>
      </div>
    </div>
  );
}


