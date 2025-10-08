import React, { useState, useMemo } from 'react';
import type { MockData, PurchaseRecord, Species, Prestataire, Role, NotificationType, Srs, Provenance, Lot, Reception } from '../types';
import Card from './shared/Card';
import Table from './shared/Table';
import type { Column } from './shared/Table';
import Modal from './shared/Modal';
import { addItem, updateItem, deleteItem } from '../services/apiService';

// A simple utility to convert object keys to snake_case for Supabase compatibility.
const toSnakeCase = (obj: any) => {
    if (typeof obj !== 'object' || obj === null) {
        return obj;
    }
    const newObj: any = {};
    for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
            const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
            newObj[snakeKey] = obj[key];
        }
    }
    return newObj;
};

interface PurchasesProps {
    data: MockData;
    reloadData: () => Promise<void>;
    currentUserRole: Role;
    showNotification: (notification: NotificationType) => void;
}

const Purchases: React.FC<PurchasesProps> = ({ data, reloadData, currentUserRole, showNotification }) => {
    const { purchaseRecords, species, prestataires, srs, provenances, lots, receptions } = data;
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentItem, setCurrentItem] = useState<Partial<PurchaseRecord> | null>(null);
    const [selectedGenus, setSelectedGenus] = useState('');

    const { speciesMap, prestataireMap, srsMap, provenanceMap, genera, speciesByGenus } = useMemo(() => {
        const speciesMap = new Map(species.map(s => [s.id, s.scientificName]));
        const prestataireMap = new Map(prestataires.map(p => [p.id, p.name]));
        const srsMap = new Map(srs.map(s => [s.id, s.name]));
        const provenanceMap = new Map(provenances.map(p => [p.id, p]));
        const genera = [...new Set(species.map(s => s.genus))].sort();
        const speciesByGenus = new Map<string, Species[]>();
        species.forEach(s => {
            const list = speciesByGenus.get(s.genus) || [];
            list.push(s);
            speciesByGenus.set(s.genus, list);
        });
        return { speciesMap, prestataireMap, srsMap, provenanceMap, genera, speciesByGenus };
    }, [species, prestataires, srs, provenances]);

    const filteredPurchases = useMemo(() => {
        return purchaseRecords.filter(p => {
            const speciesName = species.find(s => s.id === p.speciesId)?.commonName || '';
            const prestataireName = prestataireMap.get(p.prestataireId) || '';
            return speciesName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                   prestataireName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                   p.purchaseOrderNumber.toLowerCase().includes(searchTerm.toLowerCase());
        });
    }, [purchaseRecords, searchTerm, species, prestataireMap]);
    
    const handleOpenModal = (item: PurchaseRecord | null = null) => {
        if (item) {
            const speciesItem = species.find(s => s.id === item.speciesId);
            setSelectedGenus(speciesItem?.genus || '');
            setCurrentItem({ ...item });
        } else {
            setSelectedGenus('');
            const newItem: Partial<PurchaseRecord> = {
                purchaseType: 'Bon de commande',
                entryDate: new Date().toISOString().split('T')[0]
            };

            if (currentUserRole && currentUserRole !== 'Central SSP') {
                const userSrs = srs.find(s => s.name === currentUserRole);
                if (userSrs) {
                    newItem.srsId = userSrs.id;
                }
            }
            
            setCurrentItem(newItem);
        }
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setCurrentItem(null);
        setSelectedGenus('');
    };
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        const isNumber = (e.target as HTMLInputElement).type === 'number';
        setCurrentItem(prev => prev ? { ...prev, [name]: isNumber ? (value === '' ? undefined : parseFloat(value)) : value } : null);
    };

    const handleGenusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setSelectedGenus(e.target.value);
        setCurrentItem(prev => prev ? { ...prev, speciesId: '', provenanceId: '' } : null);
    };
    
    const handleSave = async () => {
        // Create a mutable copy to ensure srsId is present for SRS users.
        const itemToSave = { ...currentItem };

        // For SRS users creating a new record, ensure srsId is correctly set.
        // This is a safeguard against potential state update issues, as requested.
        if (!itemToSave.id && currentUserRole && currentUserRole !== 'Central SSP') {
            const userSrs = srs.find(s => s.name === currentUserRole);
            if (userSrs) {
                itemToSave.srsId = userSrs.id;
            }
        }
        
        if (!itemToSave || !itemToSave.purchaseType || !itemToSave.purchaseOrderNumber || !itemToSave.speciesId || !itemToSave.prestataireId || !itemToSave.entryDate || !itemToSave.quantityKg || !itemToSave.srsId || !itemToSave.provenanceId) {
            showNotification({ type: 'error', message: "Veuillez remplir tous les champs obligatoires."});
            return;
        }

        try {
            if (itemToSave.id) { // UPDATE
                const { id, ...updates } = itemToSave;
                await updateItem('purchaseRecords', id, toSnakeCase(updates));
                // Also update the associated lot if needed
                const lotToUpdate = lots.find(l => l.id === itemToSave.lotId);
                if(lotToUpdate) {
                    const lotUpdates = {
                        quantityKg: itemToSave.quantityKg,
                        harvestDate: itemToSave.entryDate,
                        harvestYear: new Date(itemToSave.entryDate!).getFullYear(),
                        speciesId: itemToSave.speciesId,
                        provenanceId: itemToSave.provenanceId,
                        srsId: itemToSave.srsId,
                        prestataireId: itemToSave.prestataireId,
                    };
                    await updateItem('lots', lotToUpdate.id, toSnakeCase(lotUpdates));
                }
                showNotification({ type: 'success', message: 'Commande mise à jour.' });
            } else { // CREATE
                // 1. Create the Lot first
                const year = new Date(itemToSave.entryDate!).getFullYear().toString().slice(-2);
                const provenance = provenanceMap.get(itemToSave.provenanceId!);
                if (!provenance) throw new Error("Provenance non trouvée.");
                
                const prefix = `A${year}-${provenance.code}-`;
                let maxSeq = 0;
                lots.forEach(lot => {
                    if (lot.id.startsWith(prefix)) {
                        const seqStr = lot.id.split('-').pop();
                        const seq = seqStr ? parseInt(seqStr, 10) : 0;
                        if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
                    }
                });
                const newSeq = (maxSeq + 1).toString().padStart(3, '0');
                const newLotId = `${prefix}${newSeq}`;

                const newLot: Lot = {
                    id: newLotId,
                    quantityKg: itemToSave.quantityKg!,
                    harvestYear: new Date(itemToSave.entryDate!).getFullYear(),
                    harvestDate: itemToSave.entryDate!,
                    speciesId: itemToSave.speciesId!,
                    provenanceId: itemToSave.provenanceId!,
                    srsId: itemToSave.srsId!,
                    prestataireId: itemToSave.prestataireId!,
                };
                await addItem('lots', toSnakeCase(newLot));

                // 2. Create the Purchase Record
                const newPurchase: PurchaseRecord = {
                    id: `prec-${Date.now()}-${Math.random().toString(16).slice(2)}`,
                    purchaseType: itemToSave.purchaseType!,
                    purchaseOrderNumber: itemToSave.purchaseOrderNumber!,
                    speciesId: itemToSave.speciesId!,
                    prestataireId: itemToSave.prestataireId!,
                    entryDate: itemToSave.entryDate!,
                    quantityKg: itemToSave.quantityKg!,
                    srsId: itemToSave.srsId!,
                    provenanceId: itemToSave.provenanceId!,
                    lotId: newLotId,
                };
                 await addItem('purchaseRecords', toSnakeCase(newPurchase));
                showNotification({ type: 'success', message: 'Commande et lot associé créés avec succès.' });
            }
            await reloadData();
            handleCloseModal();
        } catch (error: any) {
            console.error("Failed to save purchase", error);
            showNotification({ type: 'error', message: `Erreur: ${error.message}` });
        }
    };

    const handleDelete = async (purchase: PurchaseRecord) => {
        const receptionsExist = receptions.some(r => r.purchaseRecordId === purchase.id);
        if (receptionsExist) {
            showNotification({ type: 'error', message: 'Impossible de supprimer une commande avec des réceptions associées.' });
            return;
        }

        if (window.confirm('Voulez-vous vraiment supprimer cette commande ET le lot associé ? Cette action est irréversible.')) {
            try {
                await deleteItem('purchaseRecords', purchase.id);
                await deleteItem('lots', purchase.lotId);
                showNotification({ type: 'info', message: 'Commande et lot supprimés.' });
                await reloadData();
            } catch (error: any) {
                console.error("Failed to delete purchase", error);
                showNotification({ type: 'error', message: `Erreur lors de la suppression: ${error.message}` });
            }
        }
    };
    
    const availableProvenances = useMemo(() => {
        if (!currentItem?.speciesId) return [];
        return provenances.filter(p => p.speciesId === currentItem.speciesId);
    }, [provenances, currentItem?.speciesId]);

    const columns: Column<PurchaseRecord>[] = [
        { Header: 'N° Commande', accessor: 'purchaseOrderNumber' },
        { Header: 'Type', accessor: 'purchaseType' },
        { Header: 'Prestataire', accessor: (row) => prestataireMap.get(row.prestataireId) || 'N/A' },
        { Header: 'Espèce', accessor: (row) => species.find(s => s.id === row.speciesId)?.commonName || 'N/A' },
        { Header: 'Quantité (kg)', accessor: 'quantityKg', Cell: ({value}) => (value as number).toFixed(2) },
        { Header: 'Date Entrée', accessor: 'entryDate' },
        { Header: 'ID Lot Associé', accessor: 'lotId'},
        {
            Header: 'Actions',
            accessor: 'id',
            Cell: ({ row }) => (
                <div className="flex space-x-2">
                    <button onClick={() => handleOpenModal(row)} className="text-blue-600 hover:text-blue-900" title="Modifier">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
                    </button>
                    <button onClick={() => handleDelete(row)} className="text-red-600 hover:text-red-900" title="Supprimer">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                    </button>
                </div>
            )
        }
    ];
    
    const isSrsUser = currentUserRole !== 'Central SSP';

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-slate-800">Gestion des Commandes</h1>
            <Card>
                <div className="flex justify-between items-center mb-4">
                    <input
                        type="text"
                        placeholder="Rechercher par N°, prestataire, espèce..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full md:w-1/3 px-3 py-2 border border-slate-300 rounded-md"
                    />
                    <button onClick={() => handleOpenModal()} className="px-4 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700 shadow">
                        Ajouter Commande
                    </button>
                </div>
                <Table columns={columns} data={filteredPurchases} />
            </Card>

            {isModalOpen && currentItem && (
                 <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={currentItem.id ? 'Modifier la Commande' : 'Nouvelle Commande'}>
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <div>
                                <label className="block text-sm font-medium text-slate-700">Type de Commande</label>
                                <select name="purchaseType" value={currentItem.purchaseType} onChange={handleInputChange} className="mt-1 block w-full input-field">
                                    <option value="Bon de commande">Bon de commande</option>
                                    <option value="Marché">Marché</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700">N° Commande / Marché</label>
                                <input type="text" name="purchaseOrderNumber" value={currentItem.purchaseOrderNumber || ''} onChange={handleInputChange} className="mt-1 block w-full input-field" />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700">Prestataire</label>
                            <select name="prestataireId" value={currentItem.prestataireId || ''} onChange={handleInputChange} className="mt-1 block w-full input-field">
                                <option value="">Sélectionner...</option>
                                {prestataires.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                            </select>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Genre</label>
                                <select value={selectedGenus} onChange={handleGenusChange} className="mt-1 block w-full input-field">
                                    <option value="">Sélectionner...</option>
                                    {genera.map(g => <option key={g} value={g}>{g}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Espèce</label>
                                <select name="speciesId" value={currentItem.speciesId || ''} onChange={handleInputChange} disabled={!selectedGenus} className="mt-1 block w-full input-field disabled:bg-slate-50">
                                    <option value="">Sélectionner...</option>
                                    {selectedGenus && speciesByGenus.get(selectedGenus)?.map(s => <option key={s.id} value={s.id}>{s.commonName}</option>)}
                                </select>
                            </div>
                        </div>
                         <div>
                            <label className="block text-sm font-medium text-slate-700">Provenance</label>
                            <select name="provenanceId" value={currentItem.provenanceId || ''} onChange={handleInputChange} disabled={!currentItem.speciesId} className="mt-1 block w-full input-field disabled:bg-slate-50">
                                <option value="">Sélectionner...</option>
                                {availableProvenances.map(p => <option key={p.id} value={p.id}>{p.name} ({p.code})</option>)}
                            </select>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Date d'entrée prévue</label>
                                <input type="date" name="entryDate" value={currentItem.entryDate || ''} onChange={handleInputChange} className="mt-1 block w-full input-field"/>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700">Quantité (kg)</label>
                                <input type="number" name="quantityKg" value={currentItem.quantityKg || ''} onChange={handleInputChange} className="mt-1 block w-full input-field" readOnly={!!currentItem.id} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700">SRS de destination</label>
                                 <select 
                                     name="srsId" 
                                     value={currentItem.srsId || ''} 
                                     onChange={handleInputChange}
                                     className="mt-1 block w-full input-field"
                                 >
                                    <option value="">Sélectionner...</option>
                                    {srs.filter(s => ['SRS Azrou', 'SRS Chefchaouen', 'SRS Sidi Amira', 'SRS Marrakech'].includes(s.name)).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                                </select>
                            </div>
                        </div>
                        {currentItem.id && <p className="text-xs text-slate-500 italic">La quantité ne peut pas être modifiée après la création pour préserver l'intégrité du suivi.</p>}
                        <div className="flex justify-end space-x-3 pt-4">
                            <button onClick={handleCloseModal} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300">Annuler</button>
                            <button onClick={handleSave} className="px-4 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700">Sauvegarder</button>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
};

export default Purchases;