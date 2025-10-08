import React, { useState, useMemo } from 'react';
import type { MockData, Srs, NotificationType } from '../types';
import Card from './shared/Card';
import Table from './shared/Table';
import type { Column } from './shared/Table';
import Modal from './shared/Modal';
import { addItem, updateItem, deleteItem } from '../services/apiService';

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

interface SrsManagementProps {
    data: MockData;
    reloadData: () => Promise<void>;
    showNotification: (notification: NotificationType) => void;
}

const SrsManagement: React.FC<SrsManagementProps> = ({ data, reloadData, showNotification }) => {
    const { srs: allSrs } = data;
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [currentItem, setCurrentItem] = useState<Partial<Srs> | null>(null);

    const filteredSrs = useMemo(() => {
        return allSrs.filter(item => {
            const searchTermLower = searchTerm.toLowerCase();
            return (
                (item.name || '').toLowerCase().includes(searchTermLower) ||
                (item.dranef || '').toLowerCase().includes(searchTermLower) ||
                (item.province || '').toLowerCase().includes(searchTermLower)
            );
        });
    }, [allSrs, searchTerm]);

    const handleOpenModal = (item: Srs | null = null) => {
        setCurrentItem(item ? { ...item } : {});
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setCurrentItem(null);
    };

    const handleSave = async () => {
        if (!currentItem || !currentItem.name || !currentItem.dranef || !currentItem.province) {
            showNotification({ type: 'error', message: 'Tous les champs sont obligatoires.'});
            return;
        }

        try {
            if (currentItem.id) {
                const { id, ...updates } = currentItem;
                await updateItem('srs', id, toSnakeCase(updates));
                showNotification({ type: 'success', message: 'Station SRS mise à jour avec succès.'});
            } else {
                await addItem('srs', toSnakeCase({ ...currentItem, id: `srs-${Date.now()}-${Math.random().toString(16).slice(2)}` }));
                showNotification({ type: 'success', message: 'Station SRS ajoutée avec succès.'});
            }
            await reloadData();
            handleCloseModal();
        } catch(error) {
            console.error("Failed to save SRS", error);
            showNotification({ type: 'error', message: 'Erreur lors de la sauvegarde de la station.'});
        }
    };

    const handleDelete = async (id: string) => {
        if (window.confirm('Êtes-vous sûr de vouloir supprimer cette station ?')) {
            try {
                await deleteItem('srs', id);
                showNotification({ type: 'info', message: 'Station SRS supprimée.'});
                await reloadData();
            } catch (error) {
                console.error("Failed to delete SRS", error);
                showNotification({ type: 'error', message: 'Erreur lors de la suppression de la station.'});
            }
        }
    };
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setCurrentItem(prev => prev ? { ...prev, [name]: value } : null);
    };

    const columns: Column<Srs>[] = [
        { Header: 'Nom', accessor: 'name' },
        { Header: 'DRANEF', accessor: 'dranef' },
        { Header: 'Province', accessor: 'province' },
        {
            Header: 'Actions',
            accessor: 'id',
            Cell: ({ row }) => (
                <div className="flex space-x-2">
                    <button onClick={() => handleOpenModal(row)} className="text-blue-600 hover:text-blue-900" title="Modifier">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" /><path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" /></svg>
                    </button>
                    <button onClick={() => handleDelete(row.id)} className="text-red-600 hover:text-red-900" title="Supprimer">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
                    </button>
                </div>
            )
        }
    ];

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-slate-800">Gestion des SRS</h1>
            <Card>
                <div className="flex justify-between items-center mb-4">
                     <input
                        type="text"
                        placeholder="Rechercher par nom, DRANEF..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full md:w-1/3 px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    <button 
                        onClick={() => handleOpenModal()}
                        className="px-4 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700 transition-colors shadow focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2">
                        Ajouter une Station SRS
                    </button>
                </div>
                <Table columns={columns} data={filteredSrs} />
            </Card>

            {isModalOpen && currentItem && (
                <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={currentItem.id ? 'Modifier la Station SRS' : 'Nouvelle Station SRS'}>
                     <div className="space-y-4">
                        <div>
                            <label htmlFor="name" className="block text-sm font-medium text-slate-700">Nom de la Station</label>
                            <input type="text" name="name" value={currentItem.name || ''} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm"/>
                        </div>
                        <div>
                            <label htmlFor="dranef" className="block text-sm font-medium text-slate-700">DRANEF</label>
                            <input type="text" name="dranef" value={currentItem.dranef || ''} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm"/>
                        </div>
                         <div>
                            <label htmlFor="province" className="block text-sm font-medium text-slate-700">Province</label>
                            <input type="text" name="province" value={currentItem.province || ''} onChange={handleInputChange} className="mt-1 block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm"/>
                        </div>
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

export default SrsManagement;
