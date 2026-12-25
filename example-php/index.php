<?php
declare(strict_types=1);
header('Cache-Control: no-store');
$now = gmdate('H:i:s');
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>PHP · Serverus Local</title>
  <style>
    * { box-sizing: border-box }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 20px; font: 17px/1.5 system-ui, sans-serif; color: #12282a; background: #e9f8ef }
    main { background: white; width: min(670px, 100%); padding: clamp(24px, 6vw, 56px); border-radius: 30px }
    header, section { display: flex; gap: 14px; align-items: center; flex-wrap: wrap }
    header { font-size: 22px; font-weight: 650; letter-spacing: -.05em }
    header svg { width: 35px; fill: #00a553 }
    h1 { font-size: clamp(34px, 6vw, 58px); letter-spacing: -.055em; line-height: 1.1; margin: 44px 0 16px }
    p { margin: 0 0 35px; color: #51646a }
    section > div { background: #e2f8eb; padding: 18px 22px; border-radius: 16px; flex: 1 1 180px }
    section > div + div { background: #e1efff }
    strong { display: block; font-size: 24px; font-variant-numeric: tabular-nums }
  </style>
</head>
<body>
  <main>
    <header><svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 1 36 10 18 19 0 10zm-13 14 13 7 13-7 5 3-18 9L0 18zm0 8 13 7 13-7 5 3-18 9L0 26z"/></svg>Serverus Local</header>
    <h1>PHP is running.</h1>
    <p>Refresh the page to see the server clock change. Edit <code>index.php</code> and reload to try your own code.</p>
    <section>
      <div>PHP version<strong><?= htmlspecialchars(PHP_VERSION, ENT_QUOTES, 'UTF-8') ?></strong></div>
      <div>Server time · UTC<strong><?= $now ?></strong></div>
    </section>
  </main>
</body>
</html>
