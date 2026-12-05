<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/security.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method Not Allowed']);
    exit;
}

$input = json_decode(file_get_contents('php://input') ?: '{}', true);
if (!is_array($input)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid JSON payload']);
    exit;
}

// Server-side validation
$name = trim((string) ($input['applicantName'] ?? ''));
$village = trim((string) ($input['villageAddress'] ?? ''));
$mobile = preg_replace('/\D/', '', (string) ($input['mobile'] ?? ''));
$aadhaar = preg_replace('/\D/', '', (string) ($input['aadhaar'] ?? ''));
$dob = trim((string) ($input['dob'] ?? ''));
$appDate = trim((string) ($input['applicationDate'] ?? ''));
$consent = !empty($input['consentAccepted']);
$landRecords = $input['landRecords'] ?? [];

if (mb_strlen($name) < 2 || mb_strlen($village) < 2 || strlen($mobile) !== 10 || strlen($aadhaar) !== 12 || !$consent || !is_array($landRecords) || count($landRecords) < 1) {
    http_response_code(422);
    echo json_encode(['error' => 'कृपया सर्व आवश्यक माहिती अचूक भरा.']);
    exit;
}

$salutation = in_array($input['salutation'] ?? '', ['श्री.', 'सौ.', 'श्रीमती'], true) ? $input['salutation'] : 'श्री.';
$season = in_array($input['season'] ?? '', ['खरीप', 'रब्बी', 'उन्हाळी'], true) ? $input['season'] : 'खरीप';
$memberStatus = in_array($input['memberStatus'] ?? '', ['असून', 'नसून'], true) ? $input['memberStatus'] : 'असून';

$pdo = get_pdo();
$settings = $pdo->query('SELECT * FROM institution_settings WHERE id = 1')->fetch();
$prefix = $settings['application_prefix'] ?? 'SVPVS';
$appNumber = sprintf('%s-%s-%s', $prefix, date('Y'), strtoupper(bin2hex(random_bytes(3))));

$aadhaarMasked = 'XXXX-XXXX-' . substr($aadhaar, -4);
$aadhaarEnc = encrypt_pii($aadhaar);
$dobEnc = encrypt_pii($dob);

$pdo->beginTransaction();
try {
    $stmt = $pdo->prepare(
        'INSERT INTO applications (
            application_number, salutation, applicant_name, village_address, mobile,
            member_number, distribution_number, outlet_number, dob_encrypted,
            aadhaar_encrypted, aadhaar_masked, application_date, fixed_printed_date,
            season, season_year, member_status, total_demand_area, gat_numbers_summary,
            applicant_remarks, status, consent_accepted
        ) VALUES (
            :app_no, :salutation, :name, :village, :mobile,
            :member_no, :dist_no, :outlet_no, :dob_enc,
            :aadhaar_enc, :aadhaar_masked, :app_date, :fixed_date,
            :season, :season_year, :member_status, :demand_area, :gat_summary,
            :remarks, "pending", 1
        )'
    );
    $stmt->execute([
        ':app_no'         => $appNumber,
        ':salutation'     => $salutation,
        ':name'           => $name,
        ':village'        => $village,
        ':mobile'         => $mobile,
        ':member_no'      => trim((string) ($input['memberNumber'] ?? '')),
        ':dist_no'        => trim((string) ($input['distributionNumber'] ?? ($settings['distribution_number'] ?? '11'))),
        ':outlet_no'      => trim((string) ($input['outletNumber'] ?? '')),
        ':dob_enc'        => $dobEnc,
        ':aadhaar_enc'    => $aadhaarEnc,
        ':aadhaar_masked' => $aadhaarMasked,
        ':app_date'       => $appDate,
        ':fixed_date'     => $settings['fixed_printed_date'] ?? '25/02/2020',
        ':season'         => $season,
        ':season_year'    => $settings['season_year'] ?? '२०२५ / २०२६',
        ':member_status'  => $memberStatus,
        ':demand_area'    => trim((string) ($input['totalDemandArea'] ?? '')),
        ':gat_summary'    => trim((string) ($input['gatNumbersSummary'] ?? '')),
        ':remarks'        => trim((string) ($input['applicantRemarks'] ?? '')),
    ]);

    $applicationId = (int) $pdo->lastInsertId();

    $landStmt = $pdo->prepare(
        'INSERT INTO application_land_records (
            application_id, serial_no, water_source, gate_number, survey_gat_number,
            total_area_hectare, total_area_are, possession_area_hectare, possession_area_are,
            crop_name, demand_area_hectare, demand_area_are, remarks
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );

    $serial = 1;
    foreach (array_slice($landRecords, 0, 25) as $row) {
        $landStmt->execute([
            $applicationId,
            $serial++,
            trim((string) ($row['waterSource'] ?? '')),
            trim((string) ($row['gateNumber'] ?? '')),
            trim((string) ($row['surveyGatNumber'] ?? '')),
            trim((string) ($row['totalAreaHectare'] ?? '')),
            trim((string) ($row['totalAreaAre'] ?? '')),
            trim((string) ($row['possessionAreaHectare'] ?? '')),
            trim((string) ($row['possessionAreaAre'] ?? '')),
            trim((string) ($row['cropName'] ?? '')),
            trim((string) ($row['demandAreaHectare'] ?? '')),
            trim((string) ($row['demandAreaAre'] ?? '')),
            trim((string) ($row['remarks'] ?? '')),
        ]);
    }

    $receiptStmt = $pdo->prepare(
        'INSERT INTO application_receipts (
            application_id, application_number, applicant_name, distribution_number,
            application_date, season, season_year, demand_area, gat_numbers, remarks
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, "")'
    );
    $receiptStmt->execute([
        $applicationId,
        $appNumber,
        $salutation . ' ' . $name,
        trim((string) ($input['distributionNumber'] ?? ($settings['distribution_number'] ?? '11'))),
        $appDate,
        $season,
        $settings['season_year'] ?? '२०२५ / २०२६',
        trim((string) ($input['totalDemandArea'] ?? '')),
        trim((string) ($input['gatNumbersSummary'] ?? '')),
    ]);

    $pdo->commit();
    echo json_encode(['applicationId' => $applicationId, 'applicationNumber' => $appNumber]);
} catch (Throwable $e) {
    $pdo->rollBack();
    http_response_code(500);
    echo json_encode(['error' => 'Database error while saving application.']);
}
