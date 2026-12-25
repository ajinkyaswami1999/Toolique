import { lazy, Suspense, useState, useEffect, useMemo } from 'react';
import { useParams, useLocation, Link, Navigate } from 'react-router-dom';
import type { Tool, ToolFAQ } from '../data/tools/types';
import { loadToolBySlug, loadAdditionalFaqs, mergeToolFaqs } from '../data/tools/loadTool';
import { getToolCanonicalPath, getCategoryCanonicalPath } from '../utils/canonicalRouting';
import { buildToolBaseTitle, buildToolDescription } from '../utils/toolTitle';
import { categories } from '../data/categories';
import { getToolWorkflows } from '../data/workflows';
import { ArrowLeft, ArrowRight, Layers } from 'lucide-react';
import FAQSection from '../components/FAQSection';
import HowToUse from '../components/HowToUse';
import RelatedTools from '../components/RelatedTools';
import WorkflowModal from '../components/WorkflowModal';
import SEO from '../components/SEO';
import ToolErrorBoundary from '../components/ToolErrorBoundary';
import { saveRecentlyUsedTool } from '../utils/indexedDB';

// Lazy tool components, keyed by Tool.id in the registry
const GSTCalculator = lazy(() => import('../tools/GSTCalculator'));
const SIPCalculator = lazy(() => import('../tools/SIPCalculator'));
const EMICalculator = lazy(() => import('../tools/EMICalculator'));
const AgeCalculator = lazy(() => import('../tools/AgeCalculator'));
const ExperienceCalculator = lazy(() => import('../tools/ExperienceCalculator'));
const SQLFormatter = lazy(() => import('../tools/SQLFormatter'));
const JSONFormatter = lazy(() => import('../tools/JSONFormatter'));
const QRCodeGenerator = lazy(() => import('../tools/QRCodeGenerator'));
const ImageStudio = lazy(() => import('../tools/ImageStudio'));
const UPIQRGenerator = lazy(() => import('../tools/UPIQRGenerator'));
const TDSCalculator = lazy(() => import('../tools/TDSCalculator'));
const InHandSalaryCalculator = lazy(() => import('../tools/InHandSalaryCalculator'));

// Phase 2 - Finance (8 tools)
const FDCalculator = lazy(() => import('../tools/FDCalculator'));
const RDCalculator = lazy(() => import('../tools/RDCalculator'));
const PPFCalculator = lazy(() => import('../tools/PPFCalculator'));
const NPSCalculator = lazy(() => import('../tools/NPSCalculator'));
const GratuityCalculator = lazy(() => import('../tools/GratuityCalculator'));
const HRACalculator = lazy(() => import('../tools/HRACalculator'));
const CAGRCalculator = lazy(() => import('../tools/CAGRCalculator'));

// Phase 2 - Utilities (5 tools)
const PercentageCalculator = lazy(() => import('../tools/PercentageCalculator'));
const DateCalculator = lazy(() => import('../tools/DateCalculator'));
const CurrencyConverter = lazy(() => import('../tools/CurrencyConverter'));
const UnitConverter = lazy(() => import('../tools/UnitConverter'));

// Phase 2 - Developers (6 tools)
const Base64Tool = lazy(() => import('../tools/Base64Tool'));
const JWTDecoder = lazy(() => import('../tools/JWTDecoder'));
const UUIDGenerator = lazy(() => import('../tools/UUIDGenerator'));
const HashGenerator = lazy(() => import('../tools/HashGenerator'));
const URLEncoderDecoder = lazy(() => import('../tools/URLEncoderDecoder'));
const RegexTester = lazy(() => import('../tools/RegexTester'));
const WebsiteSeoAudit = lazy(() => import('../tools/WebsiteSeoAudit'));
const ApiTester = lazy(() => import('../tools/ApiTester'));
const AdvancedDataCleaner = lazy(() => import('../tools/AdvancedDataCleaner'));
const WebsiteCrawler = lazy(() => import('../tools/WebsiteCrawler'));
const WhatsMyIP = lazy(() => import('../tools/WhatsMyIP'));
const BiometricDeviceTester = lazy(() => import('../tools/BiometricDeviceTester'));
const InternetSpeedTest = lazy(() => import('../tools/InternetSpeedTest'));

// Phase 3 - Civil Engineering (9 tools)
const ConstructionCostCalculator = lazy(() => import('../tools/ConstructionCostCalculator'));
const BOQCalculator = lazy(() => import('../tools/BOQCalculator'));
const ConcreteCalculator = lazy(() => import('../tools/ConcreteCalculator'));
const BrickCalculator = lazy(() => import('../tools/BrickCalculator'));
const RCCCalculator = lazy(() => import('../tools/RCCCalculator'));
const SteelWeightCalculator = lazy(() => import('../tools/SteelWeightCalculator'));
const ColumnDesignCalculator = lazy(() => import('../tools/ColumnDesignCalculator'));
const SlabCalculator = lazy(() => import('../tools/SlabCalculator'));
const FoundationCalculator = lazy(() => import('../tools/FoundationCalculator'));

// Phase 3 - Architecture (7 tools)
const BuildingFeasibilityChecker = lazy(() => import('../tools/BuildingFeasibilityChecker'));
const FARFSICalculator = lazy(() => import('../tools/FARFSICalculator'));
const StaircaseCalculator = lazy(() => import('../tools/StaircaseCalculator'));
const RoomAreaCalculator = lazy(() => import('../tools/RoomAreaCalculator'));
const CarpetAreaCalculator = lazy(() => import('../tools/CarpetAreaCalculator'));
const FloorTileCalculator = lazy(() => import('../tools/FloorTileCalculator'));
const PaintCalculator = lazy(() => import('../tools/PaintCalculator'));
const WallpaperCalculator = lazy(() => import('../tools/WallpaperCalculator'));
const RampSlopeCalculator = lazy(() => import('../tools/RampSlopeCalculator'));
const AreaCalculator = lazy(() => import('../tools/AreaCalculator'));
const BuiltUpAreaCalculator = lazy(() => import('../tools/BuiltUpAreaCalculator'));
const SuperBuiltUpAreaCalculator = lazy(() => import('../tools/SuperBuiltUpAreaCalculator'));
const PlotCoverageCalculator = lazy(() => import('../tools/PlotCoverageCalculator'));
const SpacePlanningCalculator = lazy(() => import('../tools/SpacePlanningCalculator'));
const OccupancyLoadCalculator = lazy(() => import('../tools/OccupancyLoadCalculator'));
const FloorEfficiencyCalculator = lazy(() => import('../tools/FloorEfficiencyCalculator'));
const DoorSizeCalculator = lazy(() => import('../tools/DoorSizeCalculator'));
const WindowSizeCalculator = lazy(() => import('../tools/WindowSizeCalculator'));
const CorridorWidthCalculator = lazy(() => import('../tools/CorridorWidthCalculator'));
const CeilingHeightCalculator = lazy(() => import('../tools/CeilingHeightCalculator'));
const HeadroomCalculator = lazy(() => import('../tools/HeadroomCalculator'));
const ParkingSpaceCalculator = lazy(() => import('../tools/ParkingSpaceCalculator'));
const ElevatorCapacityCalculator = lazy(() => import('../tools/ElevatorCapacityCalculator'));
const FireExitWidthCalculator = lazy(() => import('../tools/FireExitWidthCalculator'));
const SiteCoverageCalculator = lazy(() => import('../tools/SiteCoverageCalculator'));
const SetbackCalculator = lazy(() => import('../tools/SetbackCalculator'));
const BuildingHeightCalculator = lazy(() => import('../tools/BuildingHeightCalculator'));
const ShadowLengthCalculator = lazy(() => import('../tools/ShadowLengthCalculator'));
const SunPathCalculator = lazy(() => import('../tools/SunPathCalculator'));
const SiteOrientationTool = lazy(() => import('../tools/SiteOrientationTool'));
const WindDirectionAnalyzer = lazy(() => import('../tools/WindDirectionAnalyzer'));
const SiteSlopeCalculator = lazy(() => import('../tools/SiteSlopeCalculator'));
const ContourIntervalCalculator = lazy(() => import('../tools/ContourIntervalCalculator'));
const ArchitecturalScaleCalculator = lazy(() => import('../tools/ArchitecturalScaleCalculator'));
const DrawingScaleConverter = lazy(() => import('../tools/DrawingScaleConverter'));
const ScaleFactorCalculator = lazy(() => import('../tools/ScaleFactorCalculator'));
const BlueprintAreaCalculator = lazy(() => import('../tools/BlueprintAreaCalculator'));
const PDFScaleMeasurementTool = lazy(() => import('../tools/PDFScaleMeasurementTool'));
const CADScaleConverter = lazy(() => import('../tools/CADScaleConverter'));
const PolygonAreaCalculator = lazy(() => import('../tools/PolygonAreaCalculator'));
const TriangleCalculator = lazy(() => import('../tools/TriangleCalculator'));
const CircleCalculator = lazy(() => import('../tools/CircleCalculator'));
const ArcCalculator = lazy(() => import('../tools/ArcCalculator'));
const AngleCalculator = lazy(() => import('../tools/AngleCalculator'));
const RadiusDiameterCalculator = lazy(() => import('../tools/RadiusDiameterCalculator'));
const DaylightFactorCalculator = lazy(() => import('../tools/DaylightFactorCalculator'));
const WindowToWallRatioCalculator = lazy(() => import('../tools/WindowToWallRatioCalculator'));
const NaturalLightingCalculator = lazy(() => import('../tools/NaturalLightingCalculator'));
const SolarExposureCalculator = lazy(() => import('../tools/SolarExposureCalculator'));
const RoomVentilationCalculator = lazy(() => import('../tools/RoomVentilationCalculator'));
const BuildingOrientationCalculator = lazy(() => import('../tools/BuildingOrientationCalculator'));
const OccupantLoadCalculator = lazy(() => import('../tools/OccupantLoadCalculator'));
const ExitCapacityCalculator = lazy(() => import('../tools/ExitCapacityCalculator'));
const AccessibleRampCalculator = lazy(() => import('../tools/AccessibleRampCalculator'));
const AccessibleToiletClearanceCalculator = lazy(() => import('../tools/AccessibleToiletClearanceCalculator'));
const ParkingRequirementCalculator = lazy(() => import('../tools/ParkingRequirementCalculator'));
const FireEscapeTravelDistanceCalculator = lazy(() => import('../tools/FireEscapeTravelDistanceCalculator'));
const FloorAreaEstimator = lazy(() => import('../tools/FloorAreaEstimator'));
const BuildingVolumeCalculator = lazy(() => import('../tools/BuildingVolumeCalculator'));
const FacadeAreaCalculator = lazy(() => import('../tools/FacadeAreaCalculator'));
const WallAreaCalculator = lazy(() => import('../tools/WallAreaCalculator'));
const GlassAreaCalculator = lazy(() => import('../tools/GlassAreaCalculator'));
const MaterialQuantityEstimator = lazy(() => import('../tools/MaterialQuantityEstimator'));
const DWGVersionChecker = lazy(() => import('../tools/DWGVersionChecker'));
const DXFViewer = lazy(() => import('../tools/DXFViewer'));
const CADLayerCounter = lazy(() => import('../tools/CADLayerCounter'));
const BIMFileInformationViewer = lazy(() => import('../tools/BIMFileInformationViewer'));
const DrawingRevisionComparator = lazy(() => import('../tools/DrawingRevisionComparator'));
const PDFDrawingMerger = lazy(() => import('../tools/PDFDrawingMerger'));


// Phase 3 - Interior Design (4 tools)
const FlooringCostCalculator = lazy(() => import('../tools/FlooringCostCalculator'));
const FalseCeilingCalculator = lazy(() => import('../tools/FalseCeilingCalculator'));
const ModularKitchenCostCalculator = lazy(() => import('../tools/ModularKitchenCostCalculator'));
const WardrobeCostCalculator = lazy(() => import('../tools/WardrobeCostCalculator'));


// Phase 4 - Image Tools Expansion
const ImageConverter = lazy(() => import('../tools/ImageConverter'));
const ImageRotator = lazy(() => import('../tools/ImageRotator'));
const ImageWatermark = lazy(() => import('../tools/ImageWatermark'));
const ImageBlur = lazy(() => import('../tools/ImageBlur'));
const BackgroundRemover = lazy(() => import('../tools/BackgroundRemover'));
const MetadataViewer = lazy(() => import('../tools/MetadataViewer'));
const ImageToBase64 = lazy(() => import('../tools/ImageToBase64'));
const Base64ToImage = lazy(() => import('../tools/Base64ToImage'));
const ImagesToZip = lazy(() => import('../tools/ImagesToZip'));


// Phase 5 - PDF Tools (17 tools)
const PDFToImage = lazy(() => import('../tools/PDFToImage'));
const PDFMerge = lazy(() => import('../tools/PDFMerge'));
const PDFSplit = lazy(() => import('../tools/PDFSplit'));
const PDFCompressor = lazy(() => import('../tools/PDFCompressor'));
const PDFPageRemover = lazy(() => import('../tools/PDFPageRemover'));
const PDFPageReorder = lazy(() => import('../tools/PDFPageReorder'));
const PDFRotate = lazy(() => import('../tools/PDFRotate'));
const PDFPasswordProtect = lazy(() => import('../tools/PDFPasswordProtect'));
const PDFUnlock = lazy(() => import('../tools/PDFUnlock'));
const PDFWatermark = lazy(() => import('../tools/PDFWatermark'));
const PDFPageNumbering = lazy(() => import('../tools/PDFPageNumbering'));
const ExtractTextPDF = lazy(() => import('../tools/ExtractTextPDF'));
const PDFMetadataViewer = lazy(() => import('../tools/PDFMetadataViewer'));
const PDFToWord = lazy(() => import('../tools/PDFToWord'));
const WordToPDF = lazy(() => import('../tools/WordToPDF'));
const ExcelToPDF = lazy(() => import('../tools/ExcelToPDF'));
const PowerPointToPDF = lazy(() => import('../tools/PowerPointToPDF'));

// New Restructured Categories Calculators
const WordCounter = lazy(() => import('../tools/WordCounter'));
const MetaTagGenerator = lazy(() => import('../tools/MetaTagGenerator'));
const DiscountCalculator = lazy(() => import('../tools/DiscountCalculator'));
const BMICalculator = lazy(() => import('../tools/BMICalculator'));
const MileageCalculator = lazy(() => import('../tools/MileageCalculator'));
const CarDepreciationCalculator = lazy(() => import('../tools/CarDepreciationCalculator'));
const PasswordGenerator = lazy(() => import('../tools/PasswordGenerator'));
const GPACalculator = lazy(() => import('../tools/GPACalculator'));

// New Web Tools
const OpenGraphPreview = lazy(() => import('../tools/OpenGraphPreview'));
const RobotsTxtGenerator = lazy(() => import('../tools/RobotsTxtGenerator'));
const SitemapGenerator = lazy(() => import('../tools/SitemapGenerator'));
const CanonicalUrlGenerator = lazy(() => import('../tools/CanonicalUrlGenerator'));
const FaviconGenerator = lazy(() => import('../tools/FaviconGenerator'));
const HtmlEntityEncoder = lazy(() => import('../tools/HtmlEntityEncoder'));
const CssMinifier = lazy(() => import('../tools/CssMinifier'));
const JsMinifier = lazy(() => import('../tools/JsMinifier'));
const CssBeautifier = lazy(() => import('../tools/CssBeautifier'));
const JsBeautifier = lazy(() => import('../tools/JsBeautifier'));

// New Developer Tools
const JSONValidator = lazy(() => import('../tools/JSONValidator'));
const JSONCompare = lazy(() => import('../tools/JSONCompare'));
const SQLMinifier = lazy(() => import('../tools/SQLMinifier'));
const XMLFormatter = lazy(() => import('../tools/XMLFormatter'));
const YAMLFormatter = lazy(() => import('../tools/YAMLFormatter'));
const HTMLFormatter = lazy(() => import('../tools/HTMLFormatter'));
const TimestampConverter = lazy(() => import('../tools/TimestampConverter'));
const CronGenerator = lazy(() => import('../tools/CronGenerator'));
const LoremIpsumGenerator = lazy(() => import('../tools/LoremIpsumGenerator'));

// New Business Tools
const ProfitMarginCalculator = lazy(() => import('../tools/ProfitMarginCalculator'));
const BreakEvenCalculator = lazy(() => import('../tools/BreakEvenCalculator'));
const ROICalculator = lazy(() => import('../tools/ROICalculator'));
const InvoiceNumberGenerator = lazy(() => import('../tools/InvoiceNumberGenerator'));
const BarcodeGenerator = lazy(() => import('../tools/BarcodeGenerator'));
const InventoryCalculator = lazy(() => import('../tools/InventoryCalculator'));
const GSTInvoiceGenerator = lazy(() => import('../tools/GSTInvoiceGenerator'));

// New Social Media Tools
const InstagramCaptionGenerator = lazy(() => import('../tools/InstagramCaptionGenerator'));
const HashtagGenerator = lazy(() => import('../tools/HashtagGenerator'));
const BioGenerator = lazy(() => import('../tools/BioGenerator'));
const YouTubeThumbnailResizer = lazy(() => import('../tools/YouTubeThumbnailResizer'));
const InstagramPostResizer = lazy(() => import('../tools/InstagramPostResizer'));
const StoryResizer = lazy(() => import('../tools/StoryResizer'));
const FacebookCoverCreator = lazy(() => import('../tools/FacebookCoverCreator'));
const LinkedInBannerResizer = lazy(() => import('../tools/LinkedInBannerResizer'));
const WhatsAppLinkGenerator = lazy(() => import('../tools/WhatsAppLinkGenerator'));

// Electrical Engineering Tools
const VoltageDropCalculator = lazy(() => import('../tools/VoltageDropCalculator'));
const CableSizeCalculator = lazy(() => import('../tools/CableSizeCalculator'));
const LoadCalculator = lazy(() => import('../tools/LoadCalculator'));
const PowerConsumptionCalculator = lazy(() => import('../tools/PowerConsumptionCalculator'));
const UPSCalculator = lazy(() => import('../tools/UPSCalculator'));
const SolarPanelCalculator = lazy(() => import('../tools/SolarPanelCalculator'));
const BatteryBackupCalculator = lazy(() => import('../tools/BatteryBackupCalculator'));
const kWToHPConverter = lazy(() => import('../tools/kWToHPConverter'));
const TransformerCalculator = lazy(() => import('../tools/TransformerCalculator'));
const LEDLightingCalculator = lazy(() => import('../tools/LEDLightingCalculator'));

const FilamentCostCalculator = lazy(() => import('../tools/FilamentCostCalculator'));
const ThreeDPrintingCostCalculator = lazy(() => import('../tools/ThreeDPrintingCostCalculator'));
const PrintProfitCalculator = lazy(() => import('../tools/PrintProfitCalculator'));
const PrintFarmRevenueCalculator = lazy(() => import('../tools/PrintFarmRevenueCalculator'));
const FilamentWeightCalculator = lazy(() => import('../tools/FilamentWeightCalculator'));
const FilamentUsageCalculator = lazy(() => import('../tools/FilamentUsageCalculator'));
const RemainingFilamentCalculator = lazy(() => import('../tools/RemainingFilamentCalculator'));
const MaterialCostComparison = lazy(() => import('../tools/MaterialCostComparison'));
const PrintTimeEstimator = lazy(() => import('../tools/PrintTimeEstimator'));
const LayerHeightCalculator = lazy(() => import('../tools/LayerHeightCalculator'));
const PrintSpeedCalculator = lazy(() => import('../tools/PrintSpeedCalculator'));
const NozzleFlowCalculator = lazy(() => import('../tools/NozzleFlowCalculator'));
const VolumetricFlowCalculator = lazy(() => import('../tools/VolumetricFlowCalculator'));
const CoolingFanRecommendation = lazy(() => import('../tools/CoolingFanRecommendation'));
const NozzleSizeComparison = lazy(() => import('../tools/NozzleSizeComparison'));
const LineWidthCalculator = lazy(() => import('../tools/LineWidthCalculator'));
const LayerWidthCalculator = lazy(() => import('../tools/LayerWidthCalculator'));
const STLVolumeCalculator = lazy(() => import('../tools/STLVolumeCalculator'));
const STLBoundingBoxCalculator = lazy(() => import('../tools/STLBoundingBoxCalculator'));
const ScaleCalculator = lazy(() => import('../tools/ScaleCalculator'));
const ModelWeightCalculator = lazy(() => import('../tools/ModelWeightCalculator'));
const ResinCostCalculator = lazy(() => import('../tools/ResinCostCalculator'));
const ResinVolumeCalculator = lazy(() => import('../tools/ResinVolumeCalculator'));
const ExposureTimeHelper = lazy(() => import('../tools/ExposureTimeHelper'));
const ElectricityCostCalculator = lazy(() => import('../tools/ElectricityCostCalculator'));
const PackagingCostCalculator = lazy(() => import('../tools/PackagingCostCalculator'));
const ShippingCostCalculator = lazy(() => import('../tools/ShippingCostCalculator'));
const MachineUtilizationCalculator = lazy(() => import('../tools/MachineUtilizationCalculator'));
const MonthlyProductionCalculator = lazy(() => import('../tools/MonthlyProductionCalculator'));
const PrintQueueTimeCalculator = lazy(() => import('../tools/PrintQueueTimeCalculator'));
const HueForgeFilamentCalculator = lazy(() => import('../tools/HueForgeFilamentCalculator'));
const HueForgeLayerCalculator = lazy(() => import('../tools/HueForgeLayerCalculator'));
const HueForgeColorSwapPlanner = lazy(() => import('../tools/HueForgeColorSwapPlanner'));
const AMSFilamentPlanner = lazy(() => import('../tools/AMSFilamentPlanner'));
const FilamentChangeEstimator = lazy(() => import('../tools/FilamentChangeEstimator'));
const PurgeWasteCalculator = lazy(() => import('../tools/PurgeWasteCalculator'));
const FlushVolumeCalculator = lazy(() => import('../tools/FlushVolumeCalculator'));
const AMSSlotPlanner = lazy(() => import('../tools/AMSSlotPlanner'));
const BuildPlateUtilizationCalculator = lazy(() => import('../tools/BuildPlateUtilizationCalculator'));
const ImageToFilamentArtMaker = lazy(() => import('../tools/ImageToFilamentArtMaker'));

// Advanced Math Studio Tools
const EquationSolver = lazy(() => import('../tools/EquationSolver'));
const MatrixCalculator = lazy(() => import('../tools/MatrixCalculator'));
const StatisticsCalculator = lazy(() => import('../tools/StatisticsCalculator'));
const DataAnalysisCalculator = lazy(() => import('../tools/DataAnalysisCalculator'));
const UnitConverterPro = lazy(() => import('../tools/UnitConverterPro'));
const GeometrySolver = lazy(() => import('../tools/GeometrySolver'));
const VolumeCalculator3D = lazy(() => import('../tools/VolumeCalculator3D'));
const ProbabilityCalculator = lazy(() => import('../tools/ProbabilityCalculator'));
const CoordinateGeometryCalculator = lazy(() => import('../tools/CoordinateGeometryCalculator'));
// Extended Math Studio Tools
const DerivativeCalculator = lazy(() => import('../tools/DerivativeCalculator'));
const IntegralCalculator = lazy(() => import('../tools/IntegralCalculator'));
const LimitCalculator = lazy(() => import('../tools/LimitCalculator'));
const GraphingCalculator = lazy(() => import('../tools/GraphingCalculator'));
const NumericalRootFinder = lazy(() => import('../tools/NumericalRootFinder'));
const NumericalIntegrationCalculator = lazy(() => import('../tools/NumericalIntegrationCalculator'));
const DifferentialEquationSolver = lazy(() => import('../tools/DifferentialEquationSolver'));
const LinearProgrammingSolver = lazy(() => import('../tools/LinearProgrammingSolver'));
const FourierTransformTool = lazy(() => import('../tools/FourierTransformTool'));
const ComplexNumberCalculator = lazy(() => import('../tools/ComplexNumberCalculator'));
const VectorCalculator = lazy(() => import('../tools/VectorCalculator'));
const RegressionCalculator = lazy(() => import('../tools/RegressionCalculator'));
const ProbabilityDistributionCalculator = lazy(() => import('../tools/ProbabilityDistributionCalculator'));
const AdvancedBOQCalculatorIndia = lazy(() => import('../tools/AdvancedBOQCalculatorIndia'));

// New QA Tools
const TestCaseGenerator = lazy(() => import('../tools/TestCaseGenerator'));
const BugReportGenerator = lazy(() => import('../tools/BugReportGenerator'));
const TestDataGenerator = lazy(() => import('../tools/TestDataGenerator'));
const BoundaryValueAnalysis = lazy(() => import('../tools/BoundaryValueAnalysis'));
const EquivalencePartitioning = lazy(() => import('../tools/EquivalencePartitioning'));
const XPathSelectorTester = lazy(() => import('../tools/XPathSelectorTester'));
const TestScenarioGenerator = lazy(() => import('../tools/TestScenarioGenerator'));
const APIResponseComparator = lazy(() => import('../tools/APIResponseComparator'));

// New Civil/Architecture Tools
const CementCalculator = lazy(() => import('../tools/CementCalculator'));
const SandCalculator = lazy(() => import('../tools/SandCalculator'));
const PlasterCalculator = lazy(() => import('../tools/PlasterCalculator'));
const PlotAreaCalculator = lazy(() => import('../tools/PlotAreaCalculator'));

// New Finance Calculators
const CompoundInterestCalculator = lazy(() => import('../tools/CompoundInterestCalculator'));
const IncomeTaxCalculator = lazy(() => import('../tools/IncomeTaxCalculator'));

// Economics Calculators
const EconomicsCalculator = lazy(() => import('../tools/EconomicsCalculator'));
const PriceElasticityDemandCalculator = lazy(() => import('../tools/economics/PriceElasticityDemandCalculator'));
const IncomeElasticityDemandCalculator = lazy(() => import('../tools/economics/IncomeElasticityDemandCalculator'));
const CrossElasticityDemandCalculator = lazy(() => import('../tools/economics/CrossElasticityDemandCalculator'));
const PriceElasticitySupplyCalculator = lazy(() => import('../tools/economics/PriceElasticitySupplyCalculator'));
const MarginalCostCalculator = lazy(() => import('../tools/economics/MarginalCostCalculator'));
const MarginalRevenueCalculator = lazy(() => import('../tools/economics/MarginalRevenueCalculator'));
const EconomicProfitCalculator = lazy(() => import('../tools/economics/EconomicProfitCalculator'));
const BreakEvenPointCalculator = lazy(() => import('../tools/economics/BreakEvenPointCalculator'));
const OpportunityCostCalculator = lazy(() => import('../tools/economics/OpportunityCostCalculator'));
const ProductionFunctionCalculator = lazy(() => import('../tools/economics/ProductionFunctionCalculator'));
const MarketEquilibriumCalculator = lazy(() => import('../tools/economics/MarketEquilibriumCalculator'));
const TotalRevenueCalculator = lazy(() => import('../tools/economics/TotalRevenueCalculator'));
const GdpGrowthRateCalculator = lazy(() => import('../tools/economics/GdpGrowthRateCalculator'));
const RealGdpCalculator = lazy(() => import('../tools/economics/RealGdpCalculator'));
const InflationRateCalculator = lazy(() => import('../tools/economics/InflationRateCalculator'));
const PurchasingPowerCalculator = lazy(() => import('../tools/economics/PurchasingPowerCalculator'));
const UnemploymentRateCalculator = lazy(() => import('../tools/economics/UnemploymentRateCalculator'));
const EconomicGrowthRuleOf70Calculator = lazy(() => import('../tools/economics/EconomicGrowthRuleOf70Calculator'));
const KeynesianNationalIncomeCalculator = lazy(() => import('../tools/economics/KeynesianNationalIncomeCalculator'));
const KeynesianMultiplierCalculator = lazy(() => import('../tools/economics/KeynesianMultiplierCalculator'));
const ComparativeAdvantageCalculator = lazy(() => import('../tools/economics/ComparativeAdvantageCalculator'));
const VelocityOfMoneyCalculator = lazy(() => import('../tools/economics/VelocityOfMoneyCalculator'));
const RealInterestRateCalculator = lazy(() => import('../tools/economics/RealInterestRateCalculator'));

// Phase 4 - Compliance & Regulatory Suite
const DPDPReadinessEvaluator = lazy(() => import('../tools/compliance/DPDPReadinessEvaluator'));
const RBIDigitalLendingChecker = lazy(() => import('../tools/compliance/RBIDigitalLendingChecker'));
const AadhaarVaultValidator = lazy(() => import('../tools/compliance/AadhaarVaultValidator'));
const CERTInIncidentCalculator = lazy(() => import('../tools/compliance/CERTInIncidentCalculator'));

// DPDP & Privacy
const DPDPComplianceChecklist = lazy(() => import('../tools/compliance/dpdp/DPDPComplianceChecklist'));
const PIIDataScanner = lazy(() => import('../tools/compliance/dpdp/PIIDataScanner'));
const PersonalDataMaskingTool = lazy(() => import('../tools/compliance/dpdp/PersonalDataMaskingTool'));
const ConsentRecordValidator = lazy(() => import('../tools/compliance/dpdp/ConsentRecordValidator'));
const PrivacyPolicyChecklist = lazy(() => import('../tools/compliance/dpdp/PrivacyPolicyChecklist'));
const DataRetentionPlanner = lazy(() => import('../tools/compliance/dpdp/DataRetentionPlanner'));
const DataBreachAssessment = lazy(() => import('../tools/compliance/dpdp/DataBreachAssessment'));
const DataPrincipalRightsTracker = lazy(() => import('../tools/compliance/dpdp/DataPrincipalRightsTracker'));

// RBI & Financial Regulations
const RBIComplianceChecklist = lazy(() => import('../tools/compliance/rbi/RBIComplianceChecklist'));
const KYCAMLControlAssessment = lazy(() => import('../tools/compliance/rbi/KYCAMLControlAssessment'));
const DigitalPaymentSecurityChecklist = lazy(() => import('../tools/compliance/rbi/DigitalPaymentSecurityChecklist'));
const TransactionReversalSLACalculator = lazy(() => import('../tools/compliance/rbi/TransactionReversalSLACalculator'));
const APISecurityChecklist = lazy(() => import('../tools/compliance/rbi/APISecurityChecklist'));
const VendorRiskAssessment = lazy(() => import('../tools/compliance/rbi/VendorRiskAssessment'));
const AccessControlAudit = lazy(() => import('../tools/compliance/rbi/AccessControlAudit'));
const RegulatoryCircularTracker = lazy(() => import('../tools/compliance/rbi/RegulatoryCircularTracker'));

// UIDAI & Aadhaar
const AadhaarDataMaskingTool = lazy(() => import('../tools/compliance/uidai/AadhaarDataMaskingTool'));
const EKYCDataValidator = lazy(() => import('../tools/compliance/uidai/EKYCDataValidator'));
const AadhaarXMLValidator = lazy(() => import('../tools/compliance/uidai/AadhaarXMLValidator'));
const KYCNameDOBMatchAnalyzer = lazy(() => import('../tools/compliance/uidai/KYCNameDOBMatchAnalyzer'));
const RDServiceHealthTester = lazy(() => import('../tools/compliance/uidai/RDServiceHealthTester'));
const AuthResponseAnalyzer = lazy(() => import('../tools/compliance/uidai/AuthResponseAnalyzer'));
const PIDXMLStructureValidator = lazy(() => import('../tools/compliance/uidai/PIDXMLStructureValidator'));
const AadhaarDataExposureScanner = lazy(() => import('../tools/compliance/uidai/AadhaarDataExposureScanner'));

// Audit & Evidence Management
const ComplianceAuditChecklist = lazy(() => import('../tools/compliance/audit/ComplianceAuditChecklist'));
const AuditEvidenceOrganizer = lazy(() => import('../tools/compliance/audit/AuditEvidenceOrganizer'));
const ControlGapAssessment = lazy(() => import('../tools/compliance/audit/ControlGapAssessment'));
const RiskRegisterGenerator = lazy(() => import('../tools/compliance/audit/RiskRegisterGenerator'));
const RemediationTracker = lazy(() => import('../tools/compliance/audit/RemediationTracker'));
const PolicyDocumentAnalyzer = lazy(() => import('../tools/compliance/audit/PolicyDocumentAnalyzer'));
const AuditReportGenerator = lazy(() => import('../tools/compliance/audit/AuditReportGenerator'));
const RegulatoryEvidenceMapping = lazy(() => import('../tools/compliance/audit/RegulatoryEvidenceMapping'));

const toolComponents: Record<string, React.ComponentType> = {
  GSTCalculator,
  SIPCalculator,
  EMICalculator,
  AgeCalculator,
  ExperienceCalculator,
  SQLFormatter,
  JSONFormatter,
  QRCodeGenerator,
  ImageStudio,
  UPIQRGenerator,
  TDSCalculator,
  InHandSalaryCalculator,

  // New Calculators Registration
  WordCounter,
  MetaTagGenerator,
  DiscountCalculator,
  BMICalculator,
  MileageCalculator,
  CarDepreciationCalculator,
  PasswordGenerator,
  BiometricDeviceTester,
  GPACalculator,

  // New Business Tools Registration
  ProfitMarginCalculator,
  BreakEvenCalculator,
  ROICalculator,
  InvoiceNumberGenerator,
  BarcodeGenerator,
  InventoryCalculator,
  GSTInvoiceGenerator,

  // New Social Media Tools Registration
  InstagramCaptionGenerator,
  HashtagGenerator,
  BioGenerator,
  YouTubeThumbnailResizer,
  InstagramPostResizer,
  StoryResizer,
  FacebookCoverCreator,
  LinkedInBannerResizer,
  WhatsAppLinkGenerator,

  // Electrical Engineering Tools Registration
  VoltageDropCalculator,
  CableSizeCalculator,
  LoadCalculator,
  PowerConsumptionCalculator,
  UPSCalculator,
  SolarPanelCalculator,
  BatteryBackupCalculator,
  kWToHPConverter,
  TransformerCalculator,
  LEDLightingCalculator,

  // New Developer Tools Registration
  JSONValidator,
  JSONCompare,
  SQLMinifier,
  XMLFormatter,
  YAMLFormatter,
  HTMLFormatter,
  TimestampConverter,
  CronGenerator,
  LoremIpsumGenerator,

  // New Web Tools Registration
  OpenGraphPreview,
  RobotsTxtGenerator,
  SitemapGenerator,
  CanonicalUrlGenerator,
  FaviconGenerator,
  HtmlEntityEncoder,
  CssMinifier,
  JsMinifier,
  CssBeautifier,
  JsBeautifier,

  // Phase 2 - Finance
  FDCalculator,
  RDCalculator,
  PPFCalculator,
  NPSCalculator,
  GratuityCalculator,
  HRACalculator,
  CAGRCalculator,

  // Phase 2 - Utilities
  PercentageCalculator,
  DateCalculator,
  CurrencyConverter,
  UnitConverter,

  // Phase 2 - Developers
  Base64Tool,
  JWTDecoder,
  UUIDGenerator,
  HashGenerator,
  URLEncoderDecoder,
  RegexTester,
  WebsiteSeoAudit,
  ApiTester,
  AdvancedDataCleaner,
  WebsiteCrawler,
  WhatsMyIP,
  InternetSpeedTest,

  // Phase 3 - Civil Engineering
  ConstructionCostCalculator,
  BOQCalculator,
  ConcreteCalculator,
  BrickCalculator,
  RCCCalculator,
  SteelWeightCalculator,
  ColumnDesignCalculator,
  SlabCalculator,
  FoundationCalculator,

  // Phase 3 - Architecture
  FARFSICalculator,
  StaircaseCalculator,
  RoomAreaCalculator,
  CarpetAreaCalculator,
  FloorTileCalculator,
  PaintCalculator,
  WallpaperCalculator,
  RampSlopeCalculator,
  AreaCalculator,
  BuiltUpAreaCalculator,
  SuperBuiltUpAreaCalculator,
  PlotCoverageCalculator,
  SpacePlanningCalculator,
  OccupancyLoadCalculator,
  FloorEfficiencyCalculator,
  DoorSizeCalculator,
  WindowSizeCalculator,
  CorridorWidthCalculator,
  CeilingHeightCalculator,
  HeadroomCalculator,
  ParkingSpaceCalculator,
  ElevatorCapacityCalculator,
  FireExitWidthCalculator,
  SiteCoverageCalculator,
  SetbackCalculator,
  BuildingHeightCalculator,
  ShadowLengthCalculator,
  SunPathCalculator,
  SiteOrientationTool,
  WindDirectionAnalyzer,
  SiteSlopeCalculator,
  ContourIntervalCalculator,
  ArchitecturalScaleCalculator,
  DrawingScaleConverter,
  ScaleFactorCalculator,
  BlueprintAreaCalculator,
  PDFScaleMeasurementTool,
  CADScaleConverter,
  PolygonAreaCalculator,
  TriangleCalculator,
  CircleCalculator,
  ArcCalculator,
  AngleCalculator,
  RadiusDiameterCalculator,
  DaylightFactorCalculator,
  WindowToWallRatioCalculator,
  NaturalLightingCalculator,
  SolarExposureCalculator,
  RoomVentilationCalculator,
  BuildingOrientationCalculator,
  OccupantLoadCalculator,
  ExitCapacityCalculator,
  AccessibleRampCalculator,
  AccessibleToiletClearanceCalculator,
  ParkingRequirementCalculator,
  FireEscapeTravelDistanceCalculator,
  FloorAreaEstimator,
  BuildingVolumeCalculator,
  FacadeAreaCalculator,
  WallAreaCalculator,
  GlassAreaCalculator,
  MaterialQuantityEstimator,
  DWGVersionChecker,
  DXFViewer,
  CADLayerCounter,
  BIMFileInformationViewer,
  DrawingRevisionComparator,
  PDFDrawingMerger,


  // Phase 3 - Interior Design
  FlooringCostCalculator,
  FalseCeilingCalculator,
  ModularKitchenCostCalculator,
  WardrobeCostCalculator,

  // Phase 4 - Image Tools Expansion
  ImageConverter,
  ImageRotator,
  ImageWatermark,
  ImageBlur,
  BackgroundRemover,
  MetadataViewer,
  ImageToBase64,
  Base64ToImage,
  ImagesToZip,

  // Phase 5 - PDF Tools
  PDFToImage,
  PDFMerge,
  PDFSplit,
  PDFCompressor,
  PDFPageRemover,
  PDFPageReorder,
  PDFRotate,
  PDFPasswordProtect,
  PDFUnlock,
  PDFWatermark,
  PDFPageNumbering,
  ExtractTextPDF,
  PDFMetadataViewer,
  PDFToWord,
  WordToPDF,
  ExcelToPDF,
  PowerPointToPDF,
  FilamentCostCalculator,
  ThreeDPrintingCostCalculator,
  PrintProfitCalculator,
  PrintFarmRevenueCalculator,
  FilamentWeightCalculator,
  FilamentUsageCalculator,
  RemainingFilamentCalculator,
  MaterialCostComparison,
  PrintTimeEstimator,
  LayerHeightCalculator,
  PrintSpeedCalculator,
  NozzleFlowCalculator,
  VolumetricFlowCalculator,
  CoolingFanRecommendation,
  NozzleSizeComparison,
  LineWidthCalculator,
  LayerWidthCalculator,
  STLVolumeCalculator,
  STLBoundingBoxCalculator,
  ScaleCalculator,
  ModelWeightCalculator,
  ResinCostCalculator,
  ResinVolumeCalculator,
  ExposureTimeHelper,
  ElectricityCostCalculator,
  PackagingCostCalculator,
  ShippingCostCalculator,
  MachineUtilizationCalculator,
  MonthlyProductionCalculator,
  PrintQueueTimeCalculator,
  HueForgeFilamentCalculator,
  HueForgeLayerCalculator,
  HueForgeColorSwapPlanner,
  AMSFilamentPlanner,
  FilamentChangeEstimator,
  PurgeWasteCalculator,
  FlushVolumeCalculator,
  AMSSlotPlanner,
  BuildPlateUtilizationCalculator,
  ImageToFilamentArtMaker,
  EquationSolver,
  MatrixCalculator,
  StatisticsCalculator,
  DataAnalysisCalculator,
  UnitConverterPro,
  GeometrySolver,
  VolumeCalculator3D,
  ProbabilityCalculator,
  CoordinateGeometryCalculator,
  DerivativeCalculator,
  IntegralCalculator,
  LimitCalculator,
  GraphingCalculator,
  NumericalRootFinder,
  NumericalIntegrationCalculator,
  DifferentialEquationSolver,
  LinearProgrammingSolver,
  FourierTransformTool,
  ComplexNumberCalculator,
  VectorCalculator,
  RegressionCalculator,
  ProbabilityDistributionCalculator,
  AdvancedBOQCalculatorIndia,
  TestCaseGenerator,
  BugReportGenerator,
  TestDataGenerator,
  BoundaryValueAnalysis,
  EquivalencePartitioning,
  XPathSelectorTester,
  TestScenarioGenerator,
  APIResponseComparator,
  CementCalculator,
  SandCalculator,
  PlasterCalculator,
  PlotAreaCalculator,
  CompoundInterestCalculator,
  IncomeTaxCalculator,
  BuildingFeasibilityChecker,
  EconomicsCalculator,
  PriceElasticityDemandCalculator,
  IncomeElasticityDemandCalculator,
  CrossElasticityDemandCalculator,
  PriceElasticitySupplyCalculator,
  MarginalCostCalculator,
  MarginalRevenueCalculator,
  EconomicProfitCalculator,
  BreakEvenPointCalculator,
  OpportunityCostCalculator,
  ProductionFunctionCalculator,
  MarketEquilibriumCalculator,
  TotalRevenueCalculator,
  GdpGrowthRateCalculator,
  RealGdpCalculator,
  InflationRateCalculator,
  PurchasingPowerCalculator,
  UnemploymentRateCalculator,
  EconomicGrowthRuleOf70Calculator,
  KeynesianNationalIncomeCalculator,
  KeynesianMultiplierCalculator,
  ComparativeAdvantageCalculator,
  VelocityOfMoneyCalculator,
  RealInterestRateCalculator,

  // Compliance & Regulatory Suite
  DPDPReadinessEvaluator,
  RBIDigitalLendingChecker,
  AadhaarVaultValidator,
  CERTInIncidentCalculator,

  // DPDP & Privacy
  DPDPComplianceChecklist,
  PIIDataScanner,
  PersonalDataMaskingTool,
  ConsentRecordValidator,
  PrivacyPolicyChecklist,
  DataRetentionPlanner,
  DataBreachAssessment,
  DataPrincipalRightsTracker,

  // RBI & Financial Regulations
  RBIComplianceChecklist,
  KYCAMLControlAssessment,
  DigitalPaymentSecurityChecklist,
  TransactionReversalSLACalculator,
  APISecurityChecklist,
  VendorRiskAssessment,
  AccessControlAudit,
  RegulatoryCircularTracker,

  // UIDAI & Aadhaar
  AadhaarDataMaskingTool,
  EKYCDataValidator,
  AadhaarXMLValidator,
  KYCNameDOBMatchAnalyzer,
  RDServiceHealthTester,
  AuthResponseAnalyzer,
  PIDXMLStructureValidator,
  AadhaarDataExposureScanner,

  // Audit & Evidence Management
  ComplianceAuditChecklist,
  AuditEvidenceOrganizer,
  ControlGapAssessment,
  RiskRegisterGenerator,
  RemediationTracker,
  PolicyDocumentAnalyzer,
  AuditReportGenerator,
  RegulatoryEvidenceMapping,
};

const crossSuiteSuggestions: Record<string, { text: string; linkText: string; linkUrl: string; label: string }> = {
  'whats-my-ip': {
    label: 'API & Network Testing',
    text: 'Need to test REST HTTP requests or verify connection headers with your IP?',
    linkText: 'REST API Client & Studio',
    linkUrl: '/developer/api-tester'
  },
  'api-tester': {
    label: 'JSON Helper',
    text: 'Working with complex JSON payloads? Prettify, compress, or validate your parameters using the',
    linkText: 'JSON Formatter & Validator',
    linkUrl: '/developer/json-formatter'
  },
  'json-formatter': {
    label: 'API Integration',
    text: 'Need to test this JSON payload against a live HTTP API endpoint? Try the browser-based',
    linkText: 'REST API HTTP Tester',
    linkUrl: '/developer/api-tester'
  },
  'json-validator': {
    label: 'JSON Schema Diff',
    text: 'Comparing two different JSON outputs or schemas? Open the local client-side',
    linkText: 'JSON Compare',
    linkUrl: '/developer/json-compare'
  },
  'jwt-decoder': {
    label: 'API Authentication',
    text: 'Testing secure JWT-authenticated HTTP endpoints? Open the REST client to pass your decoded tokens in headers:',
    linkText: 'Launch REST API Tester',
    linkUrl: '/developer/api-tester'
  },
  'regex-tester': {
    label: 'Validation Test Design',
    text: 'Configuring input field validation pattern tests? Run BVA to calculate optimal test ranges:',
    linkText: 'Boundary Value Analysis',
    linkUrl: '/qa/boundary-value-analysis'
  },
  'xpath-tester': {
    label: 'Pattern Matching',
    text: 'Extracting dynamic page variables or text patterns? Check your matching expressions inside the',
    linkText: 'Regex Tester',
    linkUrl: '/developer/regex-tester'
  },
  'derivative-calculator': {
    label: 'Calculus Antiderivative',
    text: 'Need to compute indefinite/definite integrals or find the area under this curve? Open the',
    linkText: 'Integral Calculator with Graph',
    linkUrl: '/calculators/integral-calculator'
  },
  'integral-calculator': {
    label: 'Calculus Differentiation',
    text: 'Need to find the symbolic derivative or tangent line equation at a point? Open the',
    linkText: 'Derivative Calculator with Steps',
    linkUrl: '/calculators/derivative-calculator'
  },
  'sip-calculator': {
    label: 'CAGR Portfolio Return',
    text: 'Want to calculate the exact annualized compound growth rate on your past lump sum or mutual fund investments? Open the',
    linkText: 'CAGR Calculator',
    linkUrl: '/calculators/cagr-calculator'
  },
  'cagr-calculator': {
    label: 'SIP Mutual Funds',
    text: 'Planning ongoing monthly investments to build future wealth with compounding? Try the',
    linkText: 'SIP Calculator',
    linkUrl: '/calculators/sip-calculator'
  },
  'in-hand-salary-calculator': {
    label: 'Tax Regime Comparison',
    text: 'Need to compare your exact tax payable under the Old vs. New Tax Regime with standard deductions? Check the',
    linkText: 'Income Tax Calculator',
    linkUrl: '/calculators/income-tax-calculator'
  },
  'income-tax-calculator': {
    label: 'HRA Tax Exemption',
    text: 'Paying house rent and looking to maximize your Section 10(13A) tax relief? Calculate your exact exemption in the',
    linkText: 'HRA Calculator',
    linkUrl: '/calculators/hra-calculator'
  },
  'ppf-calculator': {
    label: 'NPS Retirement Pension',
    text: 'Planning your long-term retirement corpus alongside 80C? Forecast your monthly pension and lump sum with the',
    linkText: 'NPS Calculator',
    linkUrl: '/calculators/nps-calculator'
  },
  'nps-calculator': {
    label: 'PPF Guaranteed Wealth',
    text: 'Looking for sovereign guaranteed, 100% tax-free EEE investment options? Model 15-year growth in the',
    linkText: 'PPF Calculator',
    linkUrl: '/calculators/ppf-calculator'
  },
  'fd-calculator': {
    label: 'Recurring Deposit',
    text: 'Prefer saving a fixed amount every month rather than a lump sum? Compute monthly interest compounding in the',
    linkText: 'RD Calculator',
    linkUrl: '/calculators/rd-calculator'
  },
  'rd-calculator': {
    label: 'Fixed Deposit',
    text: 'Have a lump sum amount to lock in safe bank interest with quarterly compounding? Check returns in the',
    linkText: 'FD Calculator',
    linkUrl: '/calculators/fd-calculator'
  },
  'sql-formatter': {
    label: 'SQL Practice Academy',
    text: 'Master SQL queries, joins, and indexing with interactive coding interview challenges:',
    linkText: 'SQL Academy Track',
    linkUrl: '/academy/sql'
  },
  'sql-minifier': {
    label: 'SQL Beautifier',
    text: 'Need to format or read complex multiline database queries with proper indentation?',
    linkText: 'SQL Formatter',
    linkUrl: '/developer/sql-formatter'
  },
  'website-crawler': {
    label: 'Technical SEO',
    text: 'Auditing page meta tags, OpenGraph data, and indexing headers for this URL? Run the',
    linkText: 'Website SEO Audit Tool',
    linkUrl: '/developer/website-seo-audit'
  },
  'website-seo-audit': {
    label: 'Robots & Crawling',
    text: 'Need to set crawler directives or generate search engine sitemaps for your domain? Open',
    linkText: 'Robots.txt Generator',
    linkUrl: '/developer/robots-txt-generator'
  },
  'cron-generator': {
    label: 'Timestamp Converter',
    text: 'Working with scheduled batch jobs and UTC timestamp conversions? Open the',
    linkText: 'Unix Timestamp Converter',
    linkUrl: '/developer/timestamp-converter'
  },
  'base64-encoder-decoder': {
    label: 'JWT Token Debugger',
    text: 'Decoding base64url JSON Web Tokens or checking authorization claims? Inspect tokens in the',
    linkText: 'JWT Decoder & Debugger',
    linkUrl: '/developer/jwt-decoder'
  },
  'building-feasibility-checker': {
    label: 'Plot Area Dimensions',
    text: 'Need to calculate irregular polygon plots or convert Guntha/Bigha/Gaj to sq. meters first? Open',
    linkText: 'Plot Area Calculator',
    linkUrl: '/architecture/plot-area-calculator'
  },
  'plot-area-calculator': {
    label: 'Statutory Feasibility & Bye-Laws',
    text: 'Want to check permissible FAR, setbacks, and NBC 2016 building clearances for this plot? Run the',
    linkText: 'Building Feasibility & Bye-Law Checker',
    linkUrl: '/architecture/building-feasibility-checker'
  },
  'far-fsi-calculator': {
    label: 'Complete Site Feasibility Report',
    text: 'Looking for multi-tier state bye-law checks, 2D buildable envelope, and fire clearances? Check',
    linkText: 'Building Feasibility & Bye-Law Checker',
    linkUrl: '/architecture/building-feasibility-checker'
  },
  'dpdp-readiness-evaluator': {
    label: 'Cybersecurity Incident Notice',
    text: 'Facing an active security incident or breach? Track the mandatory 6-hour statutory reporting window with the',
    linkText: 'CERT-In 6-Hour Incident Reporter',
    linkUrl: '/compliance/cert-in-incident-calculator'
  },
  'rbi-digital-lending-checker': {
    label: 'Data Governance Audit',
    text: 'Audit FinTech and digital lending borrower data protection compliance under the',
    linkText: 'DPDP Act 2023 Readiness Evaluator',
    linkUrl: '/compliance/dpdp-readiness-evaluator'
  },
  'aadhaar-data-vault-validator': {
    label: 'Hardware RD Service Diagnostics',
    text: 'Need to diagnose local loopback ports (11100–11105) for Mantra, Morpho, or Startek scanners? Run',
    linkText: 'Biometric Device Tester (L0/L1)',
    linkUrl: '/compliance/biometric-device-tester'
  },
  'biometric-device-tester': {
    label: 'UIDAI Aadhaar Data Vault',
    text: 'Validating Aadhaar numbers or implementing mandatory surrogate tokenization? Check the',
    linkText: 'UIDAI Aadhaar Vault & Verhoeff Validator',
    linkUrl: '/compliance/aadhaar-data-vault-validator'
  },
  'cert-in-incident-calculator': {
    label: 'Statutory DPDP Exposure',
    text: 'Evaluating potential breach liability under Section 33 of the DPDP Act? Assess exposure with the',
    linkText: 'DPDP Act 2023 Readiness Evaluator',
    linkUrl: '/compliance/dpdp-readiness-evaluator'
  },
  'internet-speed-test': {
    label: 'Public IP & Network Telemetry',
    text: 'Need to inspect your public IPv4/IPv6 address, ISP hostname, and DNS leak info? Check',
    linkText: "What's My IP & Network Diagnostic",
    linkUrl: '/developer/whats-my-ip'
  }
};

interface ToolPageProps {
  overrideSlug?: string;
}

interface CategoryNav {
  name: string;
  path: string;
}

function getCategoryNav(tool: Tool): CategoryNav {
  if (tool.category === '3d-printing') return { name: '3D Printing Tools', path: '/3d-printing-tools' };
  if (tool.category === 'math-studio') return { name: 'Math Studio', path: '/math-studio' };
  if (['architecture', 'civil', 'interior'].includes(tool.category)) return { name: 'Architecture', path: '/architecture' };
  const categoryObj = categories.find((c) => c.id === tool.category);
  return {
    name: categoryObj ? categoryObj.name : tool.category,
    path: getCategoryCanonicalPath(tool.category),
  };
}

// Combined Schema markup for Answer Engine Optimization (AEO)
function buildToolSchema(tool: Tool, toolUrl: string, nav: CategoryNav, faqs: ToolFAQ[]) {
  const breadcrumbItems = [
    { '@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': 'https://www.toolique.in/' },
    { '@type': 'ListItem', 'position': 2, 'name': nav.name, 'item': `https://www.toolique.in${nav.path}` },
    { '@type': 'ListItem', 'position': 3, 'name': tool.name, 'item': toolUrl },
  ];

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        '@id': `${toolUrl}#breadcrumb`,
        'itemListElement': breadcrumbItems
      },
      {
        '@type': ['WebApplication', 'SoftwareApplication'],
        '@id': `${toolUrl}#webapp`,
        'name': tool.name,
        'url': toolUrl,
        'description': tool.shortDescription,
        'applicationCategory': tool.category === 'finance' ? 'FinanceApplication' : tool.category === 'developer' ? 'DeveloperApplication' : 'UtilityApplication',
        'operatingSystem': 'All',
        'browserRequirements': 'Requires JavaScript. Requires HTML5.',
        'isAccessibleForFree': true,
        ...(tool.keywords && tool.keywords.length > 0 ? { 'featureList': tool.keywords.slice(0, 8).join(', ') } : {}),
        'offers': {
          '@type': 'Offer',
          'price': '0',
          'priceCurrency': 'INR'
        }
      },
      ...(tool.howToUse && tool.howToUse.length > 0 ? [{
        '@type': 'HowTo',
        '@id': `${toolUrl}#howto`,
        'name': `How to use ${tool.name}`,
        'step': tool.howToUse.map((stepText, index) => ({
          '@type': 'HowToStep',
          'position': index + 1,
          'text': stepText
        }))
      }] : []),
      ...(faqs.length > 0 ? [{
        '@type': 'FAQPage',
        '@id': `${toolUrl}#faq`,
        'mainEntity': faqs.map(faq => ({
          '@type': 'Question',
          'name': faq.question,
          'acceptedAnswer': {
            '@type': 'Answer',
            'text': faq.answer
          }
        }))
      }] : [])
    ]
  };
}

function getPrimaryWorkflow(tool: Tool) {
  const toolWorkflows = getToolWorkflows(tool.slug);
  return toolWorkflows.find(w => {
    if (tool.category === 'developer' || tool.category === 'web') {
      return ['api-payload-inspection', 'sql-database-optimization', 'web-seo-engineering'].includes(w.id);
    }
    if (tool.category === 'qa') {
      return ['manual-test-design', 'api-json-validation', 'web-automation-locators'].includes(w.id);
    }
    if (tool.category === 'architecture' || tool.category === 'civil') {
      return ['statutory-zoning-feasibility', 'plot-to-material', 'room-to-finish'].includes(w.id);
    }
    if (tool.category === 'finance' || (tool.category as string) === 'calculators' || tool.category === 'math-studio') {
      return ['salary-tax-planning', 'wealth-investment-compounding', 'retirement-pension-planning', 'calculus-analysis'].includes(w.id);
    }
    return true;
  }) || toolWorkflows[0];
}

const LEGACY_SLUG_REDIRECTS: Record<string, string> = {
  'days-between-dates': '/calculators/date-calculator',
};

export default function ToolPage({ overrideSlug }: ToolPageProps = {}) {
  const { slug: paramSlug } = useParams<{ slug: string }>();
  const { pathname } = useLocation();
  const slug = overrideSlug || paramSlug || '';
  const legacyRedirect = LEGACY_SLUG_REDIRECTS[slug];

  // ---- All hooks run unconditionally, before any early return ----
  const [loaded, setLoaded] = useState<{ slug: string; tool: Tool | null } | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [extraFaqs, setExtraFaqs] = useState<Record<string, ToolFAQ[]> | null>(null);
  const [isWorkflowModalOpen, setIsWorkflowModalOpen] = useState(false);

  // Load only the category module that owns this slug (not the full registry)
  useEffect(() => {
    if (legacyRedirect) return;
    let cancelled = false;
    loadToolBySlug(slug).then(
      (tool) => {
        if (!cancelled) setLoaded({ slug, tool });
      },
      (err) => {
        if (!cancelled) setLoadError(err);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [slug, legacyRedirect]);

  // Supplementary FAQs are large; fetch them in parallel and merge when ready
  useEffect(() => {
    let cancelled = false;
    loadAdditionalFaqs().then(
      (faqs) => {
        if (!cancelled) setExtraFaqs(faqs);
      },
      () => {
        if (!cancelled) setExtraFaqs({});
      }
    );
    return () => {
      cancelled = true;
    };
  }, []);

  // undefined = still loading, null = not found
  const tool: Tool | null | undefined = loaded && loaded.slug === slug ? loaded.tool : undefined;
  const canonicalPath = tool ? getToolCanonicalPath(tool.category, tool.slug) : null;
  const currentPath = pathname.replace(/\/+$/, '') || '/';
  const isCanonical = canonicalPath !== null && currentPath.toLowerCase() === canonicalPath.toLowerCase();

  // Record this tool in Recently Used history (only on the canonical URL)
  useEffect(() => {
    if (tool && isCanonical) {
      saveRecentlyUsedTool({
        id: tool.id,
        name: tool.name,
        category: tool.category,
        slug: tool.slug,
        icon: tool.icon,
        shortDescription: tool.shortDescription
      });
    }
  }, [tool, isCanonical]);

  const mergedFaqs = useMemo(
    () => (tool ? mergeToolFaqs(tool.faqs, extraFaqs?.[tool.id]) : []),
    [tool, extraFaqs]
  );
  const nav = useMemo(() => (tool ? getCategoryNav(tool) : null), [tool]);
  const toolUrl = canonicalPath ? `https://www.toolique.in${canonicalPath}` : '';
  const toolSchema = useMemo(
    () => (tool && nav ? buildToolSchema(tool, toolUrl, nav, mergedFaqs) : undefined),
    [tool, nav, toolUrl, mergedFaqs]
  );

  // ---- Early returns (after hooks) ----
  if (legacyRedirect) {
    return <Navigate to={legacyRedirect} replace />;
  }

  if (loadError) {
    // Let the app-level boundary handle it (e.g. stale chunk after a deploy)
    throw loadError;
  }

  if (tool === undefined) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4" role="status" aria-live="polite">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" aria-hidden="true"></div>
        <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Loading tool...</p>
      </div>
    );
  }

  if (tool === null || !nav || !canonicalPath) {
    return (
      <div className="text-center py-20 space-y-6 max-w-md mx-auto">
        <SEO
          title="Tool Not Found"
          description="The tool you are looking for does not exist or has been relocated. Browse the full Toolique tools directory."
          noindex
        />
        <h1 className="text-3xl font-black text-zinc-900 dark:text-white">Tool Not Found</h1>
        <p className="text-zinc-500 dark:text-zinc-400 text-sm">
          The tool you are looking for does not exist or has been relocated.
        </p>
        <Link
          to="/tools"
          className="saas-button-primary inline-flex"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Tools</span>
        </Link>
      </div>
    );
  }

  // Canonical path validation to prevent duplicate indexing across pillars (calculators/civil/architecture/etc.)
  if (!isCanonical) {
    return <Navigate to={canonicalPath} replace />;
  }

  const ActiveToolComponent = toolComponents[tool.id];
  const suggestion = crossSuiteSuggestions[tool.slug];
  const primaryWorkflow = getPrimaryWorkflow(tool);
  const workflowActiveIdx = primaryWorkflow ? primaryWorkflow.steps.findIndex(s => s.slug === tool.slug) : -1;

  return (
    <div className="space-y-8 max-w-6xl mx-auto px-4 sm:px-6">
      <SEO
        title={buildToolBaseTitle(tool)}
        description={buildToolDescription(tool)}
        keywords={tool.keywords}
        canonicalUrl={toolUrl}
        schemaMarkup={toolSchema}
      />

      {/* Breadcrumb & Navigation */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-zinc-200/50 dark:border-zinc-800/50 pb-4">
        <a
          href={nav.path}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-indigo-500 dark:text-zinc-400 dark:hover:text-indigo-400 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {nav.name}</span>
        </a>
        <nav aria-label="Breadcrumb" className="text-xs text-zinc-450 dark:text-zinc-500 font-semibold flex items-center gap-1.5">
          <a href="/" className="hover:text-indigo-500 transition-colors">Home</a>
          <span className="text-zinc-350 dark:text-zinc-700" aria-hidden="true">&gt;</span>
          <a href={nav.path} className="hover:text-indigo-500 transition-colors">
            {nav.name}
          </a>
          <span className="text-zinc-350 dark:text-zinc-700" aria-hidden="true">&gt;</span>
          <span className="text-zinc-650 dark:text-zinc-300 font-medium" aria-current="page">{tool.name}</span>
        </nav>
      </div>
      {/* Floating Project Workflow Overview Trigger Button (Right Aligned Below Breadcrumbs) */}
      {primaryWorkflow && workflowActiveIdx !== -1 && (
        <div className="flex items-center justify-end -mt-3 mb-1 animate-fadeIn">
          <button
            type="button"
            onClick={() => setIsWorkflowModalOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl bg-pastel-lavender/25 dark:bg-indigo-950/40 border border-pastel-lavender/50 dark:border-indigo-800/80 text-indigo-800 dark:text-indigo-300 hover:bg-pastel-lavender/40 dark:hover:bg-indigo-900/60 hover:border-indigo-400/50 transition shadow-xs group cursor-pointer"
          >
            <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
            <span className="text-xs font-bold flex items-center gap-1.5">
              <span className="text-zinc-500 dark:text-zinc-400 font-medium">Project Workflow:</span>
              <strong className="font-extrabold text-indigo-950 dark:text-white">{primaryWorkflow.name}</strong>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-pastel-indigo/35 text-indigo-700 dark:text-indigo-300 text-[10px] font-black uppercase">
              Step {workflowActiveIdx + 1} of {primaryWorkflow.steps.length}
            </span>
            <Layers className="w-3.5 h-3.5 text-indigo-500 group-hover:scale-110 transition-transform" />
          </button>
        </div>
      )}

      {/* Tool Header */}
      {!tool.hideLayoutHeader && (
        <div className="space-y-3 text-left">
          <h1 className="text-3xl md:text-4xl font-extrabold text-zinc-905 dark:text-zinc-50 tracking-tight">
            {tool.name}
          </h1>
          <p className="text-sm md:text-base text-zinc-500 dark:text-zinc-400 leading-relaxed max-w-4xl">
            {tool.shortDescription}
          </p>
        </div>
      )}

      {/* Main Tool Container (Immediate User Interaction) */}
      {/* translate="no": Google Translate rewrites text nodes, which corrupts
          numeric output/code and breaks React updates inside live tool UIs.
          Page copy around the workspace (header, how-to, FAQs) still translates. */}
      <section className="mt-6 notranslate" translate="no">
        {ActiveToolComponent ? (
          <ToolErrorBoundary
            toolId={tool.id}
            toolName={tool.name}
            resetKey={tool.id}
          >
            <Suspense fallback={
              <div className="p-12 saas-card flex flex-col items-center justify-center space-y-4">
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Loading tool...</p>
              </div>
            }>
              <ActiveToolComponent />
            </Suspense>
          </ToolErrorBoundary>
        ) : (
          <div className="p-8 text-center rounded-2xl bg-zinc-900 border border-zinc-800">
            Component not implemented yet: {tool.id}
          </div>
        )}
      </section>

      {/* Contextual Cross-Suite integration suggestions (Developer <-> QA) */}
      {suggestion && (
        <div className="p-5 rounded-3xl border border-pastel-indigo/40 dark:border-indigo-500/20 bg-pastel-indigo/15 dark:bg-indigo-500/5 text-left flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:border-pastel-indigo/60 transition">
          <div className="space-y-1">
            <span className="px-2 py-0.5 rounded-lg bg-pastel-indigo/35 text-indigo-800 dark:text-indigo-300 text-[9px] font-black uppercase tracking-wider">
              {suggestion.label}
            </span>
            <p className="text-xs text-zinc-655 dark:text-zinc-400 font-semibold leading-relaxed">
              {suggestion.text}{' '}
              <Link to={suggestion.linkUrl} className="text-indigo-600 dark:text-indigo-400 font-extrabold hover:underline">
                {suggestion.linkText}
              </Link>
            </p>
          </div>
          <Link
            to={suggestion.linkUrl}
            className="saas-button-primary inline-flex items-center gap-1.5 py-1.5 px-3 text-xs shrink-0 self-stretch sm:sm:self-auto justify-center"
          >
            <span>Launch Tool</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Dynamic Security & Local computation disclaimers */}
      {(tool.category === 'developer' || tool.category === 'security' || tool.category === 'qa' || tool.category === 'web') && (
        <div className="p-4 rounded-2xl border border-pastel-indigo/40 dark:border-indigo-500/20 bg-pastel-indigo/15 dark:bg-indigo-500/5 text-xs text-indigo-900 dark:text-indigo-300 font-semibold leading-relaxed">
          🔒 <strong>Privacy Sandbox:</strong> Calculations occur locally in your browser. Your inputs and tokens are never transmitted to our servers.
        </div>
      )}

      {(tool.category === 'architecture' || tool.category === 'civil') && (
        <div className="p-4 rounded-2xl border border-pastel-peach/50 dark:border-amber-500/20 bg-pastel-peach/20 dark:bg-amber-500/5 text-xs text-amber-900 dark:text-amber-300 font-semibold leading-relaxed">
          ⚠️ <strong>Regulations Note:</strong> Regulations vary by location and authority. Verify applicable local building regulations before using these results for approvals or construction.
        </div>
      )}

      {/* How to Use Section */}
      <HowToUse steps={tool.howToUse} toolName={tool.name} />

      {/* FAQs Section */}
      <FAQSection faqs={mergedFaqs} />

      {/* Educational Guide Articles */}
      {tool.sections && tool.sections.length > 0 && (
        <section className="saas-card p-6 md:p-8 text-left space-y-6">
          {tool.sections.map((section, idx) => (
            <div key={idx} className="space-y-3">
              <h2 className="text-lg md:text-xl font-bold text-zinc-900 dark:text-white border-b border-zinc-100 dark:border-zinc-800/80 pb-2">
                {section.title}
              </h2>
              <p className="text-xs md:text-sm text-zinc-600 dark:text-zinc-450 leading-relaxed whitespace-pre-line">
                {section.content}
              </p>
            </div>
          ))}
        </section>
      )}

      {/* Related Tools */}
      <RelatedTools currentToolSlug={tool.slug} category={tool.category} />

      {/* Interactive Project Workflow Overview Modal */}
      {primaryWorkflow && (
        <WorkflowModal
          workflow={primaryWorkflow}
          currentToolSlug={tool.slug}
          isOpen={isWorkflowModalOpen}
          onClose={() => setIsWorkflowModalOpen(false)}
        />
      )}
    </div>
  );
}

