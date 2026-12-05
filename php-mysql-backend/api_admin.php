<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/security.php';

$action = $_GET['action'] ?? '';
$pdo = get_pdo();

if ($action === 'login' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = json_decode(file_get_contents('php://input') ?: '{}', true);
    $username = trim((string) ($body['username'] ?? $body['email'] ?? ''));
    $password = (string) ($body['password'] ?? '');

    $stmt = $pdo->prepare('SELECT id, username, email, full_name, password_hash, role FROM admins WHERE username = ? AND is_active = 1 LIMIT 1');
    $stmt->execute([$username]);
    $admin = $stmt->fetch();

    if (!$admin || !password_verify($password, $admin['password_hash'])) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid credentials']);
        exit;
    }

    start_secure_session();
    session_regenerate_id(true);
    $_SESSION['admin_id'] = (int) $admin['id'];
    $_SESSION['admin_role'] = $admin['role'];

    $pdo->prepare('UPDATE admins SET last_login_at = NOW() WHERE id = ?')->execute([$admin['id']]);
    echo json_encode([
        'admin'     => ['id' => $admin['id'], 'email' => $admin['email'], 'name' => $admin['full_name'], 'role' => $admin['role']],
        'csrfToken' => get_csrf_token(),
    ]);
    exit;
}

$adminId = require_admin_session();

if ($action === 'list' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $q = trim((string) ($_GET['q'] ?? ''));
    $season = trim((string) ($_GET['season'] ?? ''));
    $date = trim((string) ($_GET['date'] ?? ''));

    $sql = 'SELECT id, application_number, salutation, applicant_name, village_address, mobile,
            member_number, distribution_number, outlet_number, aadhaar_masked, application_date,
            fixed_printed_date, season, season_year, member_status, total_demand_area,
            gat_numbers_summary, applicant_remarks, office_remarks, status, created_at
            FROM applications WHERE 1=1';
    $params = [];

    if ($q !== '') {
        $sql .= ' AND (application_number LIKE ? OR applicant_name LIKE ? OR mobile LIKE ?)';
        $like = '%' . $q . '%';
        array_push($params, $like, $like, $like);
    }
    if (in_array($season, ['खरीप', 'रब्बी', 'उन्हाळी'], true)) {
        $sql .= ' AND season = ?';
        $params[] = $season;
    }
    if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        $sql .= ' AND application_date = ?';
        $params[] = $date;
    }
    $sql .= ' ORDER BY created_at DESC LIMIT 500';

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    echo json_encode(['applications' => $stmt->fetchAll()]);
    exit;
}

if ($action === 'update_status' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $csrf = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? null;
    if (!verify_csrf_token($csrf)) {
        http_response_code(403);
        echo json_encode(['error' => 'Invalid CSRF token']);
        exit;
    }
    $body = json_decode(file_get_contents('php://input') ?: '{}', true);
    $id = (int) ($body['id'] ?? 0);
    $status = in_array($body['status'] ?? '', ['pending', 'approved', 'rejected'], true) ? $body['status'] : 'pending';
    $remarks = trim((string) ($body['officeRemarks'] ?? ''));

    $stmt = $pdo->prepare('UPDATE applications SET status = ?, office_remarks = ?, reviewed_by = ? WHERE id = ?');
    $stmt->execute([$status, $remarks, $adminId, $id]);
    echo json_encode(['updated' => true]);
    exit;
}

if ($action === 'update_settings' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $csrf = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? null;
    if (!verify_csrf_token($csrf)) {
        http_response_code(403);
        echo json_encode(['error' => 'Invalid CSRF token']);
        exit;
    }
    $body = json_decode(file_get_contents('php://input') ?: '{}', true);
    $stmt = $pdo->prepare(
        'UPDATE institution_settings SET fixed_printed_date = ?, season_year = ?, default_season = ?,
         distribution_number = ?, registration_line = ?, whatsapp_number = ?, application_prefix = ?,
         retention_days = ? WHERE id = 1'
    );
    $stmt->execute([
        trim((string) ($body['fixedPrintedDate'] ?? '25/02/2020')),
        trim((string) ($body['seasonYear'] ?? '२०२५ / २०२६')),
        in_array($body['defaultSeason'] ?? '', ['खरीप', 'रब्बी', 'उन्हाळी'], true) ? $body['defaultSeason'] : 'खरीप',
        trim((string) ($body['distributionNumber'] ?? '11')),
        trim((string) ($body['registrationLine'] ?? '')),
        preg_replace('/\D/', '', (string) ($body['whatsappNumber'] ?? '7588529180')),
        preg_replace('/[^A-Z0-9]/', '', strtoupper((string) ($body['applicationPrefix'] ?? 'SVPVS'))),
        max(30, min(3650, (int) ($body['retentionDays'] ?? 365))),
    ]);
    echo json_encode(['saved' => true]);
    exit;
}

http_response_code(400);
echo json_encode(['error' => 'Unknown action']);
