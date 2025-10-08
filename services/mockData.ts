
import type { MockData } from '../types';

export const initialMockData: MockData = {
  species: [
    { id: 'esp-1', scientificName: 'Cedrus atlantica', commonName: 'Cèdre de l\'Atlas', genus: 'Cedrus', group: 'Conifère', seedingCoefficientKgPer1000Plants: 0.5, rawMaterialYield: 0.3, conservationDurationYears: 10 },
    { id: 'esp-2', scientificName: 'Pinus halepensis', commonName: 'Pin d\'Alep', genus: 'Pinus', group: 'Conifère', seedingCoefficientKgPer1000Plants: 0.2, rawMaterialYield: 0.4, conservationDurationYears: 5 },
    { id: 'esp-3', scientificName: 'Quercus ilex', commonName: 'Chêne vert', genus: 'Quercus', group: 'Feuillu', seedingCoefficientKgPer1000Plants: 1.5, rawMaterialYield: 0.8, conservationDurationYears: 2 },
    { id: 'esp-4', scientificName: 'Argania spinosa', commonName: 'Arganier', genus: 'Argania', group: 'Feuillu', seedingCoefficientKgPer1000Plants: 2.0, rawMaterialYield: 0.15, conservationDurationYears: 3 },
    { id: 'esp-5', scientificName: 'Tetraclinis articulata', commonName: 'Thuya de Barbarie', genus: 'Tetraclinis', group: 'Conifère', seedingCoefficientKgPer1000Plants: 0.3, rawMaterialYield: 0.25, conservationDurationYears: 7 },
  ],
  regions: [
    { id: 'reg-01', code: 'MA', name: 'Moyen Atlas' },
    { id: 'reg-02', code: 'HA', name: 'Haut Atlas' },
    { id: 'reg-03', code: 'SM', name: 'Souss-Massa' },
    { id: 'reg-04', code: 'RI', name: 'Rif' },
  ],
  provenances: [
    { id: 'prov-01', code: 'MA-CA-AZROU', name: 'Forêt d\'Azrou', localisation: 'Près d\'Azrou', regionId: 'reg-01', speciesId: 'esp-1' },
    { id: 'prov-02', code: 'HA-PH-MAR', name: 'Vallée de l\'Ourika', localisation: 'Sud de Marrakech', regionId: 'reg-02', speciesId: 'esp-2' },
    { id: 'prov-03', code: 'SM-AS-ESS', name: 'Région d\'Essaouira', localisation: 'Côte atlantique', regionId: 'reg-03', speciesId: 'esp-4' },
  ],
  srs: [
    { id: 'srs-01', name: 'SRS Azrou', dranef: 'Fès-Meknès', province: 'Ifrane' },
    { id: 'srs-02', name: 'SRS Sidi Amira', dranef: 'Marrakech Safi', province: 'Essaouira' },
    { id: 'srs-03', name: 'SRS Chefchaouen', dranef: 'Tanger Tétouan Al Houceima', province: 'Chefchaouen' },
    { id: 'srs-04', name: 'SRS Marrakech', dranef: 'Marrakech Safi', province: 'Marrakech' },
  ],
  seedStands: [
    { id: 'MA-CA-001', name: 'Peuplement Classé Cèdre Azrou', dranef: 'Fès-Meknès', speciesId: 'esp-1', regionId: 'reg-01' },
    { id: 'HA-PH-001', name: 'Peuplement Pin Haut Atlas', dranef: 'Marrakech Safi', speciesId: 'esp-2', regionId: 'reg-02' },
    { id: 'RI-QI-001', name: 'Forêt de Chêne Rif', dranef: 'Tanger Tétouan Al Houceima', speciesId: 'esp-3', regionId: 'reg-04' },
  ],
  prestataires: [
    { id: 'prest-01', name: 'Pépinières Atlas', address: 'Route de Fès, Km 10', phone: '0524-112233' },
    { id: 'prest-02', name: 'Agri-Semences Sud', address: 'Agadir, Zone Industrielle', phone: '0528-445566' },
  ],
  lots: [
    { id: '23-CA-MA-001', numberOfBags: 10, quantityKg: 500, harvestYear: 2023, harvestDate: '2023-10-15', speciesId: 'esp-1', seedStandId: 'MA-CA-001', srsId: 'srs-01' },
    { id: 'A24-HA-PH-OUR-001', quantityKg: 150, harvestYear: 2024, harvestDate: '2024-01-20', speciesId: 'esp-2', srsId: 'srs-04', prestataireId: 'prest-01', provenanceId: 'prov-02' },
    { id: 'A23-SM-AS-ESS-001', quantityKg: 80, harvestYear: 2023, harvestDate: '2023-11-05', speciesId: 'esp-4', srsId: 'srs-02', prestataireId: 'prest-02', provenanceId: 'prov-03' },
    { id: '24-QI-RI-001', numberOfBags: 25, quantityKg: 1200, harvestYear: 2024, harvestDate: '2024-02-10', speciesId: 'esp-3', seedStandId: 'RI-QI-001', srsId: 'srs-03' },
  ],
  purchaseRecords: [
    { id: 'PREC-001', purchaseType: 'Bon de commande', purchaseOrderNumber: 'BC-2024-001', speciesId: 'esp-2', prestataireId: 'prest-01', entryDate: '2024-01-20', quantityKg: 150, srsId: 'srs-04', lotId: 'A24-HA-PH-OUR-001', provenanceId: 'prov-02' },
    { id: 'PREC-002', purchaseType: 'Marché', purchaseOrderNumber: 'M-2023-105', speciesId: 'esp-4', prestataireId: 'prest-02', entryDate: '2023-11-05', quantityKg: 80, srsId: 'srs-02', lotId: 'A23-SM-AS-ESS-001', provenanceId: 'prov-03' },
  ],
  receptions: [
    { id: 'RECP-001', purchaseRecordId: 'PREC-001', receptionReportNumber: 'PV-REC-2024-01', receptionDate: '2024-01-22', quantityReceivedKg: 150 },
    { id: 'RECP-002', purchaseRecordId: 'PREC-002', receptionReportNumber: 'PV-REC-2023-58', receptionDate: '2023-11-08', quantityReceivedKg: 80 },
  ],
  stockItems: [
    { id: 'stock-01', lotId: '23-CA-MA-001', speciesId: 'esp-1', quantityKg: 140, entryDate: '2023-11-01', srsId: 'srs-01' },
    { id: 'stock-02', lotId: 'A24-HA-PH-OUR-001', speciesId: 'esp-2', quantityKg: 150, entryDate: '2024-01-22', srsId: 'srs-04' },
    { id: 'stock-03', lotId: 'A23-SM-AS-ESS-001', speciesId: 'esp-4', quantityKg: 50, entryDate: '2023-11-08', srsId: 'srs-02' },
    { id: 'stock-04', lotId: '24-QI-RI-001', speciesId: 'esp-3', quantityKg: 900, entryDate: '2024-02-20', srsId: 'srs-03' },
  ],
  distributions: [
    { id: 'dist-01', stockItemId: 'stock-01', quantityKg: 10, destination: 'Pépinière Ifrane', distributionDate: '2024-03-01' },
    { id: 'dist-02', stockItemId: 'stock-03', quantityKg: 30, destination: 'Projet reboisement Tiznit', distributionDate: '2024-04-10' },
  ],
  qualityChecks: [
    { id: 'qc-01', lotId: '23-CA-MA-001', date: '2023-11-10', germinationRate: 92, purity: 98, moistureContent: 8, thousandSeedWeight: 50 },
    { id: 'qc-02', lotId: 'A24-HA-PH-OUR-001', date: '2024-02-01', germinationRate: 85, purity: 95, moistureContent: 10, thousandSeedWeight: 20 },
    { id: 'qc-03', lotId: 'A23-SM-AS-ESS-001', date: '2023-11-20', germinationRate: 65, purity: 90, moistureContent: 12, thousandSeedWeight: 250 },
    { id: 'qc-04', lotId: '24-QI-RI-001', date: '2024-03-05', germinationRate: 88, purity: 99, moistureContent: 7, thousandSeedWeight: 80 },
  ],
  seedTreatments: [
    { id: 'treat-01', lotId: 'A23-SM-AS-ESS-001', treatmentType: 'Scarification mécanique', startDate: '2023-12-01', endDate: '2023-12-05', operator: 'A. Alaoui', status: 'Terminé' },
    { id: 'treat-02', lotId: '23-CA-MA-001', treatmentType: 'Stratification à froid', startDate: '2024-05-20', endDate: '2024-08-20', operator: 'F. Bennani', status: 'En cours' },
  ],
  seedRequests: [
    { id: 'sreq-01', dranef: 'Fès-Meknès', province: 'Ifrane', supplyContract: 'Contrat-A', entrepreneurId: 'prest-01', speciesId: 'esp-1', calculatedSeedQuantityKg: 20, requestDate: '2024-05-10', status: 'Validé' },
    { id: 'sreq-02', dranef: 'Marrakech Safi', province: 'Marrakech', supplyContract: 'Contrat-B', entrepreneurId: 'prest-01', speciesId: 'esp-2', calculatedSeedQuantityKg: 50, requestDate: '2024-05-15', status: 'Nouveau' },
    { id: 'sreq-03', dranef: 'Marrakech Safi', province: 'Essaouira', supplyContract: 'Contrat-C', entrepreneurId: 'prest-02', speciesId: 'esp-4', calculatedSeedQuantityKg: 30, requestDate: '2024-04-01', status: 'Traité' },
  ],
  stationSeedNeeds: [
    { id: 'ssn-01', srsId: 'srs-01', speciesId: 'esp-1', requestedQuantityKg: 50, outgoingQuantity3YearsKg: 45, oldStockGerminationRate: 92, submissionDate: '2024-06-01' },
    { id: 'ssn-02', srsId: 'srs-02', speciesId: 'esp-4', requestedQuantityKg: 100, outgoingQuantity3YearsKg: 80, oldStockGerminationRate: 65, submissionDate: '2024-06-05' },
  ],
  evaluationPrograms: [
    { id: 'PE-2024-A1B2', speciesId: 'esp-1', srsId: 'srs-01', province: 'Ifrane', programmedDate: '2024-09-15', status: 'Planifié', seedStandId: 'MA-CA-001' },
    { id: 'PE-2024-C3D4', speciesId: 'esp-3', srsId: 'srs-03', province: 'Chefchaouen', programmedDate: '2024-04-10', realDate: '2024-04-12', status: 'Terminé', seedStandId: 'RI-QI-001' },
  ],
  fructificationEvaluations: [
    {
      id: 'FE-2024-001', programId: 'PE-2024-C3D4', evaluationDate: '2024-04-12', standName: 'Forêt de Chêne Rif', srsId: 'srs-03', speciesId: 'esp-3',
      participants: 'M. Tazi, L. Fassi', healthStatus: 'Bon', overallFructification: 4, fruitMaturity: 'En cours de maturation',
      treeEvaluations: [
        { id: 'tree-01', circumference: 120, height: 15, totalFructiferousBranches: 50, sampledBranches: 5, fruitsOnSampledBranches: 250, totalFruitsOnTree: 2500, fruitsOnGround: 3, fructificationIndex: 4 },
        { id: 'tree-02', circumference: 135, height: 16, totalFructiferousBranches: 60, sampledBranches: 6, fruitsOnSampledBranches: 360, totalFruitsOnTree: 3600, fruitsOnGround: 4, fructificationIndex: 5 },
      ]
    }
  ],
  // FIX: Remove `as any` cast now that `TreeEvaluation` and `MockData` types are correct.
  treeEvaluations: [
      { id: 'tree-01', circumference: 120, height: 15, totalFructiferousBranches: 50, sampledBranches: 5, fruitsOnSampledBranches: 250, totalFruitsOnTree: 2500, fruitsOnGround: 3, fructificationIndex: 4, fructificationEvaluationId: 'FE-2024-001' },
      { id: 'tree-02', circumference: 135, height: 16, totalFructiferousBranches: 60, sampledBranches: 6, fruitsOnSampledBranches: 360, totalFruitsOnTree: 3600, fruitsOnGround: 4, fructificationIndex: 5, fructificationEvaluationId: 'FE-2024-001' },
  ],
  gisLayers: [
    { id: 'gis-1', name: 'Limites_Parc_Ifrane.shp', format: 'SHP', importDate: '2024-01-15', fileSize: 1250, geoJSON: {}, isVisible: false },
    { id: 'gis-2', name: 'Points_Source_Arganier.kml', format: 'KML', importDate: '2024-02-20', fileSize: 85, geoJSON: {}, isVisible: false },
  ],
};
