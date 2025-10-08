
import { createClient } from '@supabase/supabase-js';
import type { MockData, FructificationEvaluation } from '../types';

// ====================================================================
// ✅ Supabase Data Service
// ====================================================================
// This service connects to the Supabase backend to perform real database operations.
// It replaces the previous in-memory mock data store.

// 1. SUPABASE CLIENT INITIALIZATION
// !!! IMPORTANT SECURITY WARNING !!!
// Do not commit your Supabase credentials to version control.
// These are included here for ease of development but should be replaced
// with environment variables in a production environment.
const supabaseUrl = 'https://lwkzpzbafqevrkfehtfp.supabase.co'; // <-- ⚠️ REMPLACEZ PAR VOTRE URL
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx3a3pwemJhZnFldnJrZmVodGZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk3NDQ3NjAsImV4cCI6MjA3NTMyMDc2MH0.Ukz8A4pPa4r6dH9NjYG5WdishLgsWLvn3YeksgaMvII'; // <-- ⚠️ REMPLACEZ PAR VOTRE CLÉ ANON

if (supabaseUrl.includes('VOTRE_URL') || supabaseAnonKey.includes('VOTRE_CLÉ')) {
    // This provides a clearer error in the UI if the user forgets to add credentials.
    // We'll throw an error that gets caught in App.tsx and displayed to the user.
    throw new Error("Veuillez configurer vos identifiants Supabase dans services/apiService.ts.");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Helper to map our frontend type keys to Supabase table names
export const tableMap = {
    species: 'species',
    regions: 'regions',
    provenances: 'provenances',
    srs: 'srs',
    seedStands: 'seed_stands',
    lots: 'lots',
    seedTreatments: 'seed_treatments',
    qualityChecks: 'quality_checks',
    stockItems: 'stock_items',
    fructificationEvaluations: 'fructification_evaluations',
    treeEvaluations: 'tree_evaluations',
    seedRequests: 'seed_requests',
    evaluationPrograms: 'evaluation_programs',
    prestataires: 'prestataires',
    distributions: 'distributions',
    purchaseRecords: 'purchase_records',
    receptions: 'receptions',
    stationSeedNeeds: 'station_seed_needs',
    gisLayers: 'gis_layers',
};
type TableName = keyof typeof tableMap;


const SELECT_STRINGS: Record<string, string> = {
  species: 'id, scientificName:scientific_name, commonName:common_name, genus, group, seedingCoefficientKgPer1000Plants:seeding_coefficient_kg_per_1000_plants, rawMaterialYield:raw_material_yield, conservationDurationYears:conservation_duration_years',
  regions: 'id, code, name',
  provenances: 'id, code, name, localisation, regionId:region_id, speciesId:species_id',
  srs: 'id, name, dranef, province',
  seedStands: 'id, name, dranef, speciesId:species_id, regionId:region_id',
  lots: 'id, numberOfBags:number_of_bags, quantityKg:quantity_kg, harvestYear:harvest_year, harvestDate:harvest_date, speciesId:species_id, provenanceId:provenance_id, seedStandId:seed_stand_id, srsId:srs_id, prestataireId:prestataire_id',
  seedTreatments: 'id, lotId:lot_id, treatmentType:treatment_type, startDate:start_date, endDate:end_date, operator, status, observations',
  qualityChecks: 'id, lotId:lot_id, date, germinationRate:germination_rate, purity, moistureContent:moisture_content, thousandSeedWeight:thousand_seed_weight',
  stockItems: 'id, lotId:lot_id, speciesId:species_id, quantityKg:quantity_kg, entryDate:entry_date, srsId:srs_id',
  fructificationEvaluations: 'id, evaluationDate:evaluation_date, standName:stand_name, srsId:srs_id, programId:program_id, participants, locationX:location_x, locationY:location_y, longitude, latitude, speciesId:species_id, age, density, regenerationRate:regeneration_rate, healthStatus:health_status, samplingMethod:sampling_method, sampleSize:sample_size, overallFructification:overall_fructification, fruitMaturity:fruit_maturity, observations',
  treeEvaluations: 'id, x, y, circumference, height, totalFructiferousBranches:total_fructiferous_branches, sampledBranches:sampled_branches, fruitsOnSampledBranches:fruits_on_sampled_branches, totalFruitsOnTree:total_fruits_on_tree, fruitsOnGround:fruits_on_ground, fructificationIndex:fructification_index, fructificationEvaluationId:fructification_evaluation_id',
  seedRequests: 'id, dranef, province, supplyContract:supply_contract, entrepreneurId:entrepreneur_id, speciesId:species_id, calculatedSeedQuantityKg:calculated_seed_quantity_kg, requestDate:request_date, status',
  evaluationPrograms: 'id, speciesId:species_id, srsId:srs_id, province, programmedDate:programmed_date, realDate:real_date, status, seedStandId:seed_stand_id',
  prestataires: 'id, name, address, phone',
  distributions: 'id, stockItemId:stock_item_id, quantityKg:quantity_kg, destination, distributionDate:distribution_date',
  purchaseRecords: 'id, purchaseType:purchase_type, purchaseOrderNumber:purchase_order_number, speciesId:species_id, prestataireId:prestataire_id, entryDate:entry_date, quantityKg:quantity_kg, srsId:srs_id, lotId:lot_id, provenanceId:provenance_id',
  receptions: 'id, purchaseRecordId:purchase_record_id, receptionReportNumber:reception_report_number, receptionDate:reception_date, quantityReceivedKg:quantity_received_kg, fileName:file_name',
  stationSeedNeeds: 'id, srsId:srs_id, speciesId:species_id, requestedQuantityKg:requested_quantity_kg, outgoingQuantity3YearsKg:outgoing_quantity_3_years_kg, oldStockGerminationRate:old_stock_germination_rate, submissionDate:submission_date',
  gisLayers: 'id, name, format, importDate:import_date, fileSize:file_size, geoJSON:geo_json, isVisible:is_visible',
};

// 2. DATA FETCHING
export const fetchAllData = async (): Promise<MockData> => {
    const tableNames = Object.keys(tableMap) as TableName[];
    
    const promises = tableNames.map(tableName => {
        const selectString = SELECT_STRINGS[tableName] || '*';
        return supabase.from(tableMap[tableName]).select(selectString);
    });

    const results = await Promise.all(promises);

    const data: Partial<MockData> = {};
    let hasError = false;

    results.forEach((res, index) => {
        const tableName = tableNames[index];
        if (res.error) {
            console.error(`Error fetching ${tableName}:`, res.error);
            hasError = true;
            (data as any)[tableName] = [];
        } else {
            (data as any)[tableName] = res.data || [];
        }
    });
    
    if (hasError) {
        throw new Error('One or more tables failed to load from Supabase.');
    }

    // Re-nest tree evaluations into fructification evaluations
    if (data.fructificationEvaluations && data.treeEvaluations) {
        const treeEvalsByParentId = (data.treeEvaluations as any[]).reduce((acc, te) => {
            const parentId = te.fructificationEvaluationId;
            if (!acc[parentId]) acc[parentId] = [];
            acc[parentId].push(te);
            return acc;
        }, {} as Record<string, any[]>);

        data.fructificationEvaluations.forEach((fe: any) => {
            fe.treeEvaluations = treeEvalsByParentId[fe.id] || [];
        });
    }

    return data as MockData;
};


// 3. GENERIC CRUD OPERATIONS

export const addItem = async (tableName: TableName, item: any): Promise<any> => {
    // Fructification evaluation data is nested, we need to handle it separately.
    let treeEvaluations: any[] | undefined;
    if (tableName === 'fructificationEvaluations' && item.treeEvaluations) {
        treeEvaluations = item.treeEvaluations;
        delete item.treeEvaluations; // Don't insert this into the main table
    }

    const { data, error } = await supabase
        .from(tableMap[tableName])
        .insert(item)
        .select()
        .single();

    if (error) throw error;

    // If there were tree evaluations, insert them now with the parent ID
    if (tableName === 'fructificationEvaluations' && treeEvaluations) {
        const treesToInsert = treeEvaluations.map(t => ({
            ...t,
            fructification_evaluation_id: data.id
        }));
        const { error: treeError } = await supabase.from('tree_evaluations').insert(treesToInsert);
        if (treeError) {
            console.error("Failed to insert tree evaluations, but parent was created:", treeError);
            // Optionally, we could try to delete the parent record here for consistency
        }
    }

    return data;
};

export const addItems = async (tableName: TableName, items: any[]): Promise<any[]> => {
    const { data, error } = await supabase
        .from(tableMap[tableName])
        .insert(items)
        .select();
    if (error) throw error;
    return data || [];
};

export const updateItem = async (tableName: TableName, id: string, updates: any): Promise<any> => {
     let treeEvaluations: any[] | undefined;
    if (tableName === 'fructificationEvaluations' && updates.treeEvaluations) {
        treeEvaluations = updates.treeEvaluations;
        delete updates.treeEvaluations;
    }
    
    const { data, error } = await supabase
        .from(tableMap[tableName])
        .update(updates)
        .eq('id', id)
        .select()
        .single();
        
    if (error) throw error;

    if (tableName === 'fructificationEvaluations' && treeEvaluations) {
        // Simple approach: delete old and insert new. More complex logic could be used for updates.
        await supabase.from('tree_evaluations').delete().eq('fructification_evaluation_id', id);
        const treesToInsert = treeEvaluations.map(t => ({
            ...t,
            fructification_evaluation_id: data.id
        }));
        if (treesToInsert.length > 0) {
            await supabase.from('tree_evaluations').insert(treesToInsert);
        }
    }

    return data;
};

export const deleteItem = async (tableName: TableName, id: string): Promise<void> => {
    // For fructification evaluations, Supabase will handle cascade delete if set up correctly
    const { error } = await supabase
        .from(tableMap[tableName])
        .delete()
        .eq('id', id);
    if (error) throw error;
};

export const deleteItems = async (tableName: TableName, ids: string[]): Promise<void> => {
    const { error } = await supabase
        .from(tableMap[tableName])
        .delete()
        .in('id', ids);
    if (error) throw error;
};

// 4. MOCK AI FUNCTION (UNCHANGED)
// NOTE: This function remains a mock. To integrate with a real AI, this would be replaced.
export const getAIInsights = async (summary: any): Promise<string> => {
    console.log("Simulating AI insights call with summary:", summary);
    
    return new Promise(resolve => {
        setTimeout(() => {
            const insights = [
                `**Alert Stock** : Le stock total de ${summary.totalStockKg.toFixed(2)} kg est critique. Prioriser les nouvelles récoltes et achats pour les espèces en déficit.`,
                `**Contrôle Qualité** : Avec ${summary.pendingQc} lots non-conformes, une révision des protocoles de contrôle ou des fournisseurs est nécessaire pour améliorer la qualité.`,
                `**Déficit Majeur** : Le déficit pour ${summary.deficits[0]?.speciesName || 'certaines espèces'} est important. Lancer un programme d'évaluation de fructification pour cette espèce.`
            ];
            resolve(insights.join('\n\n'));
        }, 1500); 
    });
};
