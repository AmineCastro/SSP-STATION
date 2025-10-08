

import React, { useMemo } from 'react';
// FIX: Imported Lot type for explicit map typing.
import type { MockData, Role, Lot } from '../types';
import Card from './shared/Card';
import Table from './shared/Table';
import type { Column } from './shared/Table';

interface StockMovementsProps {
    data: MockData;
    currentUserRole: Role;
}

interface MovementRow {
    id: string; // speciesId
    speciesName: string;
    initialStock: number;
    entries: number;
    exits: number;
    currentStock: number;
}

const StockMovements: React.FC<StockMovementsProps> = ({ data, currentUserRole }) => {
    const { species, stockItems, distributions, lots } = data;

    const movementData = useMemo(() => {
        const speciesMap = new Map(species.map(s => [s.id, s.commonName]));
        const movementMap = new Map<string, MovementRow>();

        species.forEach(s => {
            movementMap.set(s.id, {
                id: s.id,
                speciesName: s.commonName,
                initialStock: 0,
                entries: 0,
                exits: 0,
                currentStock: 0,
            });
        });

        // Calculate current stock from all stock items
        stockItems.forEach(item => {
            const row = movementMap.get(item.speciesId);
            if (row) {
                // FIX: Ensure item.quantityKg is treated as a number to prevent arithmetic errors.
                row.currentStock += Number(item.quantityKg || 0);
            }
        });
        
        // Calculate total exits from distributions
        distributions.forEach(dist => {
            const stockItem = stockItems.find(si => si.id === dist.stockItemId);
            if (stockItem) {
                const row = movementMap.get(stockItem.speciesId);
                if (row) {
                    // FIX: Ensure dist.quantityKg is treated as a number to prevent arithmetic errors.
                    row.exits += Number(dist.quantityKg || 0);
                }
            }
        });

        // FIX: The original logic for calculating entries was flawed.
        // The correct approach is to reconstruct the total entered quantity for each species.
        // The total entered quantity is the sum of what's currently in stock plus everything that has been distributed.
        movementMap.forEach(row => {
            row.entries = row.currentStock + row.exits;
        });
        
        // Calculate initial stock by working backwards. This assumes the report is for all time.
        movementMap.forEach(row => {
            row.initialStock = 0; // Assuming we are tracking from the beginning of time.
        });

        return Array.from(movementMap.values()).filter(
            row => row.initialStock !== 0 || row.entries !== 0 || row.exits !== 0 || row.currentStock !== 0
        ).sort((a, b) => a.speciesName.localeCompare(b.speciesName));

    }, [species, stockItems, distributions]);

    const columns: Column<MovementRow>[] = [
        { Header: 'Espèce', accessor: 'speciesName' },
        { Header: 'Stock Initial (Kg)', accessor: (row) => row.initialStock.toFixed(2) },
        { Header: 'Semences Entrantes (Kg)', accessor: (row) => row.entries.toFixed(2) },
        { Header: 'Semences Sortantes (Kg)', accessor: (row) => row.exits.toFixed(2) },
        { Header: 'Stock Courant (Kg)', accessor: (row) => row.currentStock.toFixed(2) },
    ];

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold text-slate-800">Mouvements de Stock</h1>
            <Card>
                <div className="mb-4">
                    <p className="text-slate-600">Ce tableau récapitule les mouvements de stock pour l'année en cours.</p>
                </div>
                <Table columns={columns} data={movementData} />
            </Card>
        </div>
    );
};

export default StockMovements;