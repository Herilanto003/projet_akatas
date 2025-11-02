import React from 'react';
import { prescriptionsAPI } from '../../services/api';

export default function PrescriptionsPage({ isDarkMode = false }) {
  const [list, setList] = React.useState([]);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    try {
      const res = await prescriptionsAPI.myList();
      const arr = Array.isArray(res?.data) ? res.data : res;
      setList(arr || []);
    } catch (e) {
      console.error('Failed to load prescriptions', e);
      setList([]);
    } finally { setLoading(false); }
  }

  async function handleDownload(id, filename) {
    try {
      const blob = await prescriptionsAPI.download(id);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const w = window.open(url, '_blank');
      if (!w) {
        // fallback: create an anchor to download
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || 'ordonnance.pdf';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch (e) {
      console.error('Download failed', e);
      alert('Impossible de télécharger le fichier');
    }
  }

  return (
    <div className={`min-h-screen p-6 ${isDarkMode ? 'bg-slate-900 text-slate-100' : 'bg-gray-50 text-gray-900'}`}>
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Mes ordonnances</h1>

        {loading ? (
          <div>Chargement...</div>
        ) : list.length === 0 ? (
          <div>Aucune ordonnance disponible.</div>
        ) : (
          <div className="space-y-4">
            {list.map((p) => (
              <div key={p.id} className={`p-4 rounded-lg ${isDarkMode ? 'bg-slate-800' : 'bg-white'} shadow-sm`}> 
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold">Ordonnance #{p.id}</div>
                    <div className="text-sm text-gray-500">Créée le: {new Date(p.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {p.fileUrl ? (
                      <button onClick={() => handleDownload(p.id, `ordonnance-${p.id}.pdf`)} className="px-3 py-2 bg-green-600 text-white rounded">Télécharger</button>
                    ) : (
                      <span className="text-sm text-gray-400">Fichier non disponible</span>
                    )}
                  </div>
                </div>
                {p.notes && <p className="mt-3 text-sm">Notes: {p.notes}</p>}
                {Array.isArray(p.items) && p.items.length > 0 && (
                  <div className="mt-3">
                    <div className="font-semibold text-sm">Contenu:</div>
                    <ul className="list-disc ml-5 text-sm">
                      {p.items.map((it, i) => (
                        <li key={i}>{it.medicament} — {it.dosage} — {it.quantite} — {it.frequence}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
