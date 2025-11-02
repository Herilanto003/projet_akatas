import React from 'react';
import { prescriptionsAPI, practiciensAPI } from '../../services/api';

export default function PrescriptionModal({ open, onClose, rendezvousId, patient, practicienId, isDarkMode, onCreated, initialPrescription = null }) {
  const [practicien, setPracticien] = React.useState(null);
  const [items, setItems] = React.useState([{ medicament: '', quantite: '', dosage: '', duree: '' }]);
  const [notes, setNotes] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!open) {
      setItems([{ medicament: '', quantite: '', dosage: '', duree: '' }]);
      setNotes('');
      setLoading(false);
      setPracticien(null);
    }
  }, [open]);

  // populate when editing an existing prescription
  React.useEffect(() => {
    if (!open) return;
    if (initialPrescription) {
      const it = Array.isArray(initialPrescription.items) && initialPrescription.items.length > 0
        ? initialPrescription.items.map(x => ({
            medicament: x.medicament || x.name || '',
            quantite: x.quantite || x.qty || '',
            dosage: x.dosage || x.posologie || '',
            duree: x.duree || x.frequence || x.duration || ''
          }))
        : [{ medicament: '', quantite: '', dosage: '', duree: '' }];
      setItems(it);
      setNotes(initialPrescription.notes || '');
    }
  }, [open, initialPrescription]);

  React.useEffect(() => {
    if (!open || !practicienId) return;
    let mounted = true;
    (async () => {
      try {
        const res = await practiciensAPI.getById(practicienId);
        const p = res?.data ? res.data : res;
        if (mounted) setPracticien(p || null);
      } catch (e) {
        // If backend returns 403 (no permission), don't spam console and continue gracefully
        if (e?.response?.status === 403) {
          console.info('no permission to fetch practicien details, continuing without them', practicienId);
        } else {
          console.warn('failed to load practicien for prescription modal', e);
        }
        if (mounted) setPracticien(null);
      }
    })();
    return () => { mounted = false; };
  }, [open, practicienId]);

  const addRow = () => setItems((s) => [...s, { medicament: '', quantite: '', dosage: '', duree: '' }]);
  const removeRow = (i) => setItems((s) => s.filter((_, idx) => idx !== i));
  const updateRow = (i, key, value) => setItems((s) => s.map((r, idx) => idx === i ? { ...r, [key]: value } : r));

  async function submit() {
    if (!rendezvousId || !practicienId || !patient?.id) return alert('Données manquantes');
    setLoading(true);
    try {
      // filter out empty rows
      const payloadItems = items.filter(it => it.medicament || it.dosage || it.quantite || it.duree);
  // Ensure we send the backend-expected field name `rendezVousId` (capital V)
  // If editing an existing prescription we still create a new version (backend doesn't expose update endpoint)
  const res = await prescriptionsAPI.create({ rendezVousId: rendezvousId, practicienId, patientId: patient.id, items: payloadItems, notes });
      onCreated && onCreated(res);
      onClose();
      alert(initialPrescription ? 'Ordonnance mise à jour (version enregistrée)' : 'Ordonnance créée');
    } catch (e) {
      console.error('prescription create error', e);
      alert('Erreur création ordonnance');
    } finally {
      setLoading(false);
    }
  }

  if (!open) return null;

  const cardClass = isDarkMode ? 'bg-slate-800 text-slate-100' : 'bg-white';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4">
      <div className={`${cardClass} rounded-2xl max-w-xl w-full p-6` }>
        <h3 className="text-lg font-bold mb-3">Rédiger une ordonnance</h3>
        <p className="text-sm mb-4">Patient: {patient?.utilisateur?.prenom} {patient?.utilisateur?.nom}</p>

        <div className="space-y-3 max-h-72 overflow-auto mb-4">
          {items.map((row, i) => (
            <div key={i} className="grid grid-cols-4 gap-2 items-center">
              <input className="border p-2 rounded" placeholder="Médicament" value={row.medicament} onChange={(e) => updateRow(i, 'medicament', e.target.value)} />
              <input className="border p-2 rounded" placeholder="Quantité" value={row.quantite} onChange={(e) => updateRow(i, 'quantite', e.target.value)} />
              <input className="border p-2 rounded" placeholder="Posologie" value={row.dosage} onChange={(e) => updateRow(i, 'dosage', e.target.value)} />
              <div className="flex gap-2">
                <input className="border p-2 rounded" placeholder="Durée" value={row.duree} onChange={(e) => updateRow(i, 'duree', e.target.value)} />
                <button className="ml-2 text-red-600" onClick={() => removeRow(i)}>×</button>
              </div>
            </div>
          ))}
        </div>

        <div className="mb-4">
          <textarea className="w-full border p-2 rounded" rows={4} placeholder="Notes / indication" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        <div className="flex gap-3 justify-end">
          <button className="px-4 py-2 rounded bg-gray-200" onClick={addRow}>Ajouter ligne</button>
          <button className="px-4 py-2 rounded bg-gray-100" onClick={onClose}>Annuler</button>
          <button className="px-4 py-2 rounded bg-green-500 text-white" onClick={submit} disabled={loading}>{loading ? 'Envoi...' : 'Envoyer'}</button>
        </div>
      </div>
    </div>
  );
}
