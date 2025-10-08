import React, { useState, useMemo, useEffect } from 'react';
import type { MockData, PurchaseRecord, Species, Lot, Provenance, Srs, Prestataire, SeedStand, StockItem, Reception, Role, NotificationType } from '../types';
import Card from './shared/Card';
import Table from './shared/Table';
import type { Column } from './shared/Table';
import Modal from './shared/Modal';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
// FIX: Import addItem to persist new stock entries.
import { addItem } from '../services/apiService';

interface StockEntriesProps {
    data: MockData;
    // FIX: Changed setData to reloadData to refetch data from the server after mutations.
    reloadData: () => Promise<void>;
    currentUserRole: Role;
    // FIX: Added showNotification for user feedback.
    showNotification: (notification: NotificationType) => void;
}

interface StockEntryRow {
    id: string; // stock item id
    lotId: string;
    speciesId: string;
    speciesName: string;
    quantityKg: number;
    entryDate: string;
    srsName: string;
    origin: 'Récolte' | 'Achat';
    sourceName: string; // Prestataire name or Seed Stand name
    purchaseRecordId?: string;
}

interface MemoizedData {
    speciesMap: Map<string, Species>;
    prestataireMap: Map<string, Prestataire>;
    lotMap: Map<string, Lot>;
    srsMap: Map<string, Srs>;
    seedStandMap: Map<string, SeedStand>;
    purchaseRecordMapByLotId: Map<string, PurchaseRecord>;
    provenanceMap: Map<string, Provenance>;
    purchaseRecordMapById: Map<string, PurchaseRecord>;
    receptionMapByPurchaseId: Map<string, Reception[]>;
}

const DetailsModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    entry: StockEntryRow | null;
    dataMaps: MemoizedData;
}> = ({ isOpen, onClose, entry, dataMaps }) => {
    if (!isOpen || !entry) return null;

    const { lotMap, purchaseRecordMapById, provenanceMap, receptionMapByPurchaseId } = dataMaps;
    const lot = lotMap.get(entry.lotId);
    const purchaseRecord = entry.purchaseRecordId ? purchaseRecordMapById.get(entry.purchaseRecordId) : null;
    const provenance = lot?.provenanceId ? provenanceMap.get(lot.provenanceId) : null;

    let receptionReportNumber: string | undefined = undefined;
    if (purchaseRecord) {
        const receptionsForPurchase = receptionMapByPurchaseId.get(purchaseRecord.id);
        if (receptionsForPurchase) {
            const matchingReception = receptionsForPurchase.find(r => 
                r.receptionDate === entry.entryDate && r.quantityReceivedKg === entry.quantityKg
            );
            if (matchingReception) {
                receptionReportNumber = matchingReception.receptionReportNumber;
            }
        }
    }


    const DetailItem: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
        <div>
            <dt className="text-sm font-medium text-slate-700">{label}</dt>
            <dd className="mt-1 text-sm text-slate-900 font-semibold">{value || 'N/A'}</dd>
        </div>
    );

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Détails de l'Entrée: Lot ${entry.lotId}`}>
            <div className="space-y-6">
                <Card className="bg-slate-50">
                     <h3 className="text-lg font-semibold text-slate-800 mb-3 border-b pb-2">Informations Générales</h3>
                     <dl className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <DetailItem label="Espèce" value={entry.speciesName} />
                        <DetailItem label="Quantité entrée" value={`${entry.quantityKg.toFixed(2)} kg`} />
                        <DetailItem label="Date d'entrée" value={new Date(entry.entryDate).toLocaleDateString()} />
                        <DetailItem label="SRS de stockage" value={entry.srsName} />
                     </dl>
                </Card>

                 <Card className="bg-slate-50">
                     <h3 className="text-lg font-semibold text-slate-800 mb-3 border-b pb-2">Détails du Lot</h3>
                     <dl className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <DetailItem label="ID du Lot" value={lot?.id} />
                        <DetailItem label="Origine" value={lot?.prestataireId ? 'Achat' : 'Récolte'} />
                        <DetailItem label="Année de récolte/achat" value={lot?.harvestYear} />
                        {provenance && <DetailItem label="Provenance" value={`${provenance.name} (${provenance.code})`} />}
                     </dl>
                </Card>
                
                <Card className="bg-slate-50">
                    <h3 className="text-lg font-semibold text-slate-800 mb-3 border-b pb-2">Informations sur la Source</h3>
                    <dl className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <DetailItem label="Origine" value={entry.origin} />
                         <DetailItem label="Source" value={entry.sourceName} />
                    </dl>
                    {purchaseRecord && (
                        <>
                            <h4 className="text-md font-semibold text-slate-700 mt-4 pt-4 border-t">Détails de l'Achat</h4>
                            <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
                                <DetailItem label="Type d'achat" value={purchaseRecord.purchaseType} />
                                <DetailItem label="N° BC / Marché" value={purchaseRecord.purchaseOrderNumber} />
                                <DetailItem label="N° PV Réception" value={receptionReportNumber} />
                            </dl>
                        </>
                    )}
                </Card>
                 <div className="flex justify-end pt-2">
                    <button onClick={onClose} className="px-4 py-2 bg-slate-200 text-slate-800 rounded-md hover:bg-slate-300">Fermer</button>
                </div>
            </div>
        </Modal>
    );
};

const MonthlyReportView: React.FC<{
    data: MockData;
    currentUserRole: Role;
    dataMaps: MemoizedData;
}> = ({ data, currentUserRole, dataMaps }) => {
    
    const [reportYear, setReportYear] = useState(new Date().getFullYear());
    const [reportMonth, setReportMonth] = useState(new Date().getMonth() + 1); // 1-12
    
    const userSrsIdForReport = useMemo(() => {
        if (currentUserRole === 'Central SSP') return 'all';
        const userSrs = data.srs.find(s => s.name === currentUserRole);
        return userSrs?.id || 'all';
    }, [currentUserRole, data.srs]);

    const [reportSrs, setReportSrs] = useState(userSrsIdForReport);

    useEffect(() => {
        setReportSrs(userSrsIdForReport);
    }, [userSrsIdForReport]);

    const { years, months } = useMemo(() => {
        const allDates = data.stockItems.map(si => new Date(si.entryDate));
        const years = [...new Set(allDates.map(d => d.getFullYear()))].sort((a,b) => b-a);
        const months = [
            {value: 1, name: 'Janvier'}, {value: 2, name: 'Février'}, {value: 3, name: 'Mars'},
            {value: 4, name: 'Avril'}, {value: 5, name: 'Mai'}, {value: 6, name: 'Juin'},
            {value: 7, name: 'Juillet'}, {value: 8, name: 'Août'}, {value: 9, name: 'Septembre'},
            {value: 10, name: 'Octobre'}, {value: 11, name: 'Novembre'}, {value: 12, name: 'Décembre'},
        ];
        return { years, months };
    }, [data.stockItems]);

    const reportData = useMemo(() => {
        const { speciesMap, lotMap, srsMap, seedStandMap, provenanceMap, purchaseRecordMapByLotId } = dataMaps;

        const enrichedItems = data.stockItems
            .filter(item => {
                const itemDate = new Date(item.entryDate);
                const matchesSrs = reportSrs === 'all' || item.srsId === reportSrs;
                return itemDate.getFullYear() === reportYear && itemDate.getMonth() + 1 === reportMonth && matchesSrs;
            })
            .map(item => {
                const lot = lotMap.get(item.lotId);
                if (!lot) return null;
                const species = speciesMap.get(item.speciesId);
                if (!species) return null;

                const purchase = purchaseRecordMapByLotId.get(lot.id);
                let mode = '';
                let source = 'N/A';
                
                if (purchase) {
                    mode = `${purchase.purchaseType} ${purchase.purchaseOrderNumber}`;
                    const provenance = provenanceMap.get(lot.provenanceId || '');
                    source = provenance ? provenance.name : 'Inconnue';
                } else if (lot.seedStandId) {
                    mode = 'Récolte SRS';
                    const seedStand = seedStandMap.get(lot.seedStandId);
                    source = seedStand ? seedStand.name : 'Inconnu';
                } else {
                    mode = 'Origine Inconnue';
                }
                
                return {
                    ...item,
                    group: species.group,
                    speciesName: species.commonName,
                    mode,
                    source,
                };
            })
            .filter((item): item is NonNullable<typeof item> => item !== null);
        
        const grouped = enrichedItems.reduce((acc, item) => {
            if (!acc[item.group]) acc[item.group] = {};
            if (!acc[item.group][item.mode]) acc[item.group][item.mode] = [];
            acc[item.group][item.mode].push(item);
            return acc;
        }, {} as Record<string, Record<string, typeof enrichedItems>>);

        return grouped;

    }, [dataMaps, data.stockItems, reportYear, reportMonth, reportSrs]);
    
    const exportCsv = () => {
        const headers = ['Groupe d\'espèce', 'Mode de récolte', 'Espèce', 'Date d\'entrée', 'Provenance/Peuplement', 'Quantité (Kg)', 'N° du lot'];
        const rows: string[][] = [];

        for (const groupName in reportData) {
            for (const modeName in reportData[groupName]) {
                reportData[groupName][modeName].forEach(item => {
                    rows.push([
                        groupName,
                        modeName,
                        item.speciesName,
                        item.entryDate,
                        item.source,
                        Number(item.quantityKg || 0).toFixed(2),
                        item.lotId,
                    ]);
                });
            }
        }
        
        const csvContent = "data:text/csv;charset=utf-8," 
            + [headers.join(';'), ...rows.map(e => e.join(';'))].join('\n');
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `situation_mensuelle_${reportYear}_${reportMonth}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    return (
        <Card>
            <div className="flex justify-between items-center mb-4">
                <div className="flex items-end gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700">Année</label>
                        <select value={reportYear} onChange={e => setReportYear(Number(e.target.value))} className="mt-1 input-field">
                            {years.map(y => <option key={y} value={y}>{y}</option>)}
                        </select>
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-slate-700">Mois</label>
                        <select value={reportMonth} onChange={e => setReportMonth(Number(e.target.value))} className="mt-1 input-field">
                            {months.map(m => <option key={m.value} value={m.value}>{m.name}</option>)}
                        </select>
                    </div>
                    {currentUserRole === 'Central SSP' && (
                        <div>
                            <label className="block text-sm font-medium text-slate-700">Station SRS</label>
                            <select value={reportSrs} onChange={e => setReportSrs(e.target.value)} className="mt-1 input-field">
                                <option value="all">Toutes les stations</option>
                                {data.srs.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>
                    )}
                </div>
                 <button onClick={exportCsv} className="px-4 py-2 bg-emerald-600 text-white font-semibold rounded-md hover:bg-emerald-700">Exporter CSV</button>
            </div>
            
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 border">
                    <thead className="bg-slate-100">
                        <tr>
                            <th className="p-2 text-left text-xs font-bold text-slate-600 uppercase">Groupe d'espèce</th>
                            <th className="p-2 text-left text-xs font-bold text-slate-600 uppercase">Mode de récolte</th>
                            <th className="p-2 text-left text-xs font-bold text-slate-600 uppercase">Espèce</th>
                            <th className="p-2 text-left text-xs font-bold text-slate-600 uppercase">Date d'entrée</th>
                            <th className="p-2 text-left text-xs font-bold text-slate-600 uppercase">Provenance/Peuplement</th>
                            <th className="p-2 text-left text-xs font-bold text-slate-600 uppercase">Quantité (Kg)</th>
                            <th className="p-2 text-left text-xs font-bold text-slate-600 uppercase">N° du lot</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-slate-200">
                        {Object.keys(reportData).length === 0 ? (
                            <tr><td colSpan={7} className="text-center py-8 text-slate-500">Aucune entrée pour cette période.</td></tr>
                        ) : (
                            Object.entries(reportData).map(([groupName, modes], groupIndex) => {
                                // FIX: Explicitly type accumulator and values in reduce to prevent type errors during arithmetic operations.
                                const groupTotal = Object.values(modes).flat().reduce((sum: number, item: { quantityKg: number }) => sum + Number(item.quantityKg || 0), 0);
                                const totalRowsInGroup = Object.values(modes).reduce((sum: number, items: any[]) => sum + items.length, 0);

                                let isFirstRowOfGroup = true;
                                return (
                                    <React.Fragment key={groupIndex}>
                                        {Object.entries(modes).map(([modeName, items], modeIndex) => {
                                            // FIX: Explicitly type accumulator and values in reduce to prevent type errors during arithmetic operations.
                                            const modeTotal = items.reduce((sum: number, item: { quantityKg: number }) => sum + Number(item.quantityKg || 0), 0);
                                            let isFirstRowOfMode = true;
                                            return (
                                                <React.Fragment key={modeIndex}>
                                                    {items.map((item, itemIndex) => {
                                                        const row = (
                                                            <tr key={item.id}>
                                                                {isFirstRowOfGroup && <td className="p-2 align-top border" rowSpan={totalRowsInGroup}>{groupName}</td>}
                                                                {isFirstRowOfMode && <td className="p-2 align-top border" rowSpan={items.length + 1}>{modeName}</td>}
                                                                <td className="p-2 border">{item.speciesName}</td>
                                                                <td className="p-2 border">{item.entryDate}</td>
                                                                <td className="p-2 border">{item.source}</td>
                                                                <td className="p-2 border text-right">{Number(item.quantityKg).toFixed(2)}</td>
                                                                <td className="p-2 border">{item.lotId}</td>
                                                            </tr>
                                                        );
                                                        isFirstRowOfGroup = false;
                                                        isFirstRowOfMode = false;
                                                        return row;
                                                    })}
                                                    <tr className="bg-slate-50 font-semibold">
                                                        <td colSpan={3} className="p-2 text-right border">Sous-total</td>
                                                        <td className="p-2 text-right border">{modeTotal.toFixed(2)}</td>
                                                        <td className="p-2 border"></td>
                                                    </tr>
                                                </React.Fragment>
                                            )
                                        })}
                                        <tr className="bg-slate-200 font-bold">
                                            <td colSpan={5} className="p-2 text-right border">Total {groupName}</td>
                                            <td className="p-2 text-right border">{groupTotal.toFixed(2)}</td>
                                            <td className="p-2 border"></td>
                                        </tr>
                                    </React.Fragment>
                                );
                            })
                        )}
                    </tbody>
                     <tfoot>
                        <tr className="bg-slate-800 text-white font-bold">
                            <td colSpan={5} className="p-2 text-right">Total Général</td>
                            <td className="p-2 text-right">
                                {/* FIX: Explicitly type accumulators in reduce functions and cast quantityKg to a number to prevent arithmetic errors. */}
                                {Object.values(reportData).reduce((totalSum: number, modes: Record<string, { quantityKg?: number }[]>) => {
                                    const groupTotal = Object.values(modes).reduce((sumOfModes: number, itemsInMode: { quantityKg?: number }[]) => 
                                        sumOfModes + itemsInMode.reduce((sumOfItems: number, item: { quantityKg?: number }) => sumOfItems + Number(item.quantityKg || 0), 0), 0);
                                    return totalSum + groupTotal;
                                }, 0).toFixed(2)}
                            </td>
                            <td></td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </Card>
    )
}


const StockEntries: React.FC<StockEntriesProps> = ({ data, reloadData, currentUserRole, showNotification }) => {
    const { purchaseRecords, species, prestataires, lots, stockItems: allStockItems, srs, provenances, seedStands } = data;
    const [searchTerm, setSearchTerm] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [filterOrigin, setFilterOrigin] = useState('');
    
    const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
    const [selectedEntry, setSelectedEntry] = useState<StockEntryRow | null>(null);

    const [viewMode, setViewMode] = useState<'dashboard' | 'monthlyReport'>('dashboard');

    const visibleStockItems = useMemo(() => {
        if (!currentUserRole || currentUserRole === 'Central SSP') {
            return allStockItems;
        }
        const userSrs = srs.find(s => s.name === currentUserRole);
        const srsId = userSrs?.id;
        return srsId ? allStockItems.filter(item => item.srsId === srsId) : [];
    }, [allStockItems, currentUserRole, srs]);

    const dataMaps: MemoizedData = useMemo(() => {
        const speciesMap = new Map(species.map(s => [s.id, s]));
        const prestataireMap = new Map(prestataires.map(p => [p.id, p]));
        const lotMap = new Map(lots.map(l => [l.id, l]));
        const srsMap = new Map(srs.map(s => [s.id, s]));
        const seedStandMap = new Map(seedStands.map(ss => [ss.id, ss]));
        const purchaseRecordMapByLotId = purchaseRecords.reduce((map, p) => {
            map.set(p.lotId, p);
            return map;
        }, new Map<string, PurchaseRecord>());
        const purchaseRecordMapById = new Map(purchaseRecords.map(p => [p.id, p]));
        const provenanceMap = new Map(provenances.map(p => [p.id, p]));
        const receptionMapByPurchaseId = data.receptions.reduce((acc, r) => {
            if (!acc.has(r.purchaseRecordId)) {
                acc.set(r.purchaseRecordId, []);
            }
            acc.get(r.purchaseRecordId)!.push(r);
            return acc;
        }, new Map<string, Reception[]>());

        return { speciesMap, prestataireMap, lotMap, srsMap, seedStandMap, purchaseRecordMapByLotId, purchaseRecordMapById, provenanceMap, receptionMapByPurchaseId };
    }, [species, prestataires, lots, srs, seedStands, purchaseRecords, provenances, data.receptions]);


    const { speciesMap, lotMap, srsMap, prestataireMap, seedStandMap, purchaseRecordMapByLotId } = dataMaps;

    const filteredEntries = useMemo(() => {
        const allEntries: StockEntryRow[] = visibleStockItems.map(item => {
            const lot = lotMap.get(item.lotId);
            const speciesName = speciesMap.get(item.speciesId)?.commonName || 'Inconnu';
            const srsName = srsMap.get(item.srsId)?.name || 'Inconnu';
            
            const isPurchase = purchaseRecordMapByLotId.has(item.lotId);
            const origin: 'Récolte' | 'Achat' = isPurchase ? 'Achat' : 'Récolte';

            let sourceName = 'N/A';
            if (lot) {
                if (isPurchase && lot.prestataireId) {
                    sourceName = prestataireMap.get(lot.prestataireId)?.name || 'Inconnu';
                } else if (lot.seedStandId) {
                    sourceName = seedStandMap.get(lot.seedStandId)?.name || 'Inconnu';
                }
            }
            
            return {
                id: item.id,
                lotId: item.lotId,
                speciesId: item.speciesId,
                speciesName,
                quantityKg: Number(item.quantityKg || 0),
                entryDate: item.entryDate,
                srsName,
                origin,
                sourceName,
                purchaseRecordId: purchaseRecordMapByLotId.get(item.lotId)?.id,
            };
        });

        return allEntries.filter(entry => {
            const searchTermLower = searchTerm.toLowerCase();
            const matchesSearch = (
                entry.lotId.toLowerCase().includes(searchTermLower) ||
                entry.speciesName.toLowerCase().includes(searchTermLower) ||
                entry.sourceName.toLowerCase().includes(searchTermLower) ||
                entry.origin.toLowerCase().includes(searchTermLower)
            );

            const entryDate = new Date(entry.entryDate);
            const start = startDate ? new Date(startDate) : null;
            const end = endDate ? new Date(endDate) : null;
            if (start) start.setHours(0, 0, 0, 0);
            if (end) end.setHours(23, 59, 59, 999);
            const matchesDate = (!start || entryDate >= start) && (!end || entryDate <= end);

            const matchesOrigin = !filterOrigin || entry.origin === filterOrigin;

            return matchesSearch && matchesDate && matchesOrigin;
        });
    }, [visibleStockItems, searchTerm, startDate, endDate, filterOrigin, dataMaps]);
    
    const { totalQuantity, speciesCount, entryCount, originChartData } = useMemo(() => {
        const totalQuantity = filteredEntries.reduce((sum, entry) => sum + Number(entry.quantityKg || 0), 0);
        const speciesCount = new Set(filteredEntries.map(e => e.speciesName)).size;
        const entryCount = filteredEntries.length;
        
        const quantityByOrigin = filteredEntries.reduce((acc, entry) => {
            acc[entry.origin] = (acc[entry.origin] || 0) + Number(entry.quantityKg || 0);
            return acc;
        }, {} as Record<'Récolte' | 'Achat', number>);

        const originChartData = [
            { name: 'Récolte', value: quantityByOrigin['Récolte'] || 0 },
            { name: 'Achat', value: quantityByOrigin['Achat'] || 0 },
        ].filter(d => d.value > 0);

        return { totalQuantity, speciesCount, entryCount, originChartData };
    }, [filteredEntries]);

    const handleOpenDetails = (entry: StockEntryRow) => {
        setSelectedEntry(entry);
        setIsDetailsModalOpen(true);
    };
    
    const handleCloseDetails = () => {
        setIsDetailsModalOpen(false);
        setSelectedEntry(null);
    };

    const columns: Column<StockEntryRow>[] = [
        { Header: 'ID Lot', accessor: 'lotId' },
        { Header: 'Espèce', accessor: 'speciesName' },
        { Header: 'Origine', accessor: 'origin', Cell: ({ value }) => {
            const isPurchase = value === 'Achat';
            const color = isPurchase ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800';
// FIX: Added icon components PurchaseIcon and HarvestIcon to fix undefined error.
            const Icon = isPurchase ? PurchaseIcon : HarvestIcon;
            return <span className={`inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full ${color}`}><Icon className="mr-1.5" />{value}</span>;
        }},
        { Header: 'Source (Peuplement/Prestataire)', accessor: 'sourceName'},
        // FIX: Added type assertion to `value` to fix `toFixed` error on type `unknown`.
        { Header: 'Quantité (kg)', accessor: 'quantityKg', Cell: ({value}) => (value as number).toFixed(2)},
        { Header: 'Date Entrée', accessor: 'entryDate' },
        { Header: 'SRS', accessor: 'srsName' },
        {
            Header: 'Actions',
            accessor: 'id',
            Cell: ({ row }) => (
                <button
                    onClick={() => handleOpenDetails(row)}
                    className="px-3 py-1 bg-slate-100 text-slate-800 text-sm font-semibold rounded-md hover:bg-slate-200"
                >
                    Détails
                </button>
            )
        }
    ];

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-slate-800">Entrées en Stock</h1>
            <div className="flex items-center space-x-2 border-b border-slate-200 pb-2 mb-4">
                 <button onClick={() => setViewMode('dashboard')} className={`px-4 py-2 text-sm font-semibold rounded-md ${viewMode === 'dashboard' ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>Tableau de Bord des Entrées</button>
                 <button onClick={() => setViewMode('monthlyReport')} className={`px-4 py-2 text-sm font-semibold rounded-md ${viewMode === 'monthlyReport' ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>Situation Mensuelle des Entrées</button>
            </div>

            {viewMode === 'dashboard' ? (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <StatCard title="Quantité Totale Entrée" value={`${totalQuantity.toFixed(2)} kg`} />
                        <StatCard title="Nombre d'Entrées" value={entryCount} />
                        <StatCard title="Nombre d'Espèces" value={speciesCount} />
                        <Card>
                            <h3 className="text-sm font-medium text-slate-700 mb-2">Répartition par Origine</h3>
                            <div className="h-24">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={originChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={40} innerRadius={25}>
                                            <Cell fill="#0ea5e9" /> 
                                            <Cell fill="#10b981" /> 
                                        </Pie>
                                        <Tooltip formatter={(value: number) => `${value.toFixed(2)} kg`} />
                                        <Legend iconType="circle" />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </Card>
                    </div>

                    <Card>
                        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-4 items-end">
                            <div className="md:col-span-3 lg:col-span-2">
                                <label htmlFor="search" className="block text-sm font-medium text-slate-700">Rechercher</label>
                                <input id="search" type="text" placeholder="Lot, espèce, source..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="mt-1 w-full input-field" />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label htmlFor="startDate" className="block text-sm font-medium text-slate-700">De</label>
                                    <input id="startDate" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1 w-full input-field" />
                                </div>
                                <div>
                                    <label htmlFor="endDate" className="block text-sm font-medium text-slate-700">À</label>
                                    <input id="endDate" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="mt-1 w-full input-field" />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="filterOrigin" className="block text-sm font-medium text-slate-700">Origine</label>
                                <select id="filterOrigin" value={filterOrigin} onChange={(e) => setFilterOrigin(e.target.value)} className="mt-1 w-full input-field">
                                    <option value="">Toutes</option>
                                    <option value="Achat">Achat</option>
                                    <option value="Récolte">Récolte</option>
                                </select>
                            </div>
                        </div>
                        <Table columns={columns} data={filteredEntries} />
                    </Card>
                </>
            ) : (
                <MonthlyReportView data={data} currentUserRole={currentUserRole} dataMaps={dataMaps} />
            )}

            <DetailsModal isOpen={isDetailsModalOpen} onClose={handleCloseDetails} entry={selectedEntry} dataMaps={dataMaps} />
        </div>
    );
};

const StatCard: React.FC<{ title: string; value: string | number }> = ({ title, value }) => (
    <Card>
        <p className="text-sm font-medium text-slate-700">{title}</p>
        <p className="text-3xl font-bold text-slate-800 mt-2">{value}</p>
    </Card>
);

const PurchaseIcon: React.FC<{className?: string}> = ({className}) => (<svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 ${className}`} viewBox="0 0 20 20" fill="currentColor"><path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z" /></svg>);
const HarvestIcon: React.FC<{className?: string}> = ({className}) => (<svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 ${className}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 11c0 3.517-1.009 6.789-2.731 9.566l-2.73-9.566A4.5 4.5 0 0112 11z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 11c0-4.418 4.03-8 9-8s9 3.582 9 8-4.03 8-9 8-9-3.582-9-8z"></path></svg>);

export default StockEntries;