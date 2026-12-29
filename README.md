# Finanzas

App personal de finanzas en pesos colombianos, hecha con Rust (Laravel for Rust), Inertia, React y shadcn/ui.

## Qué hace

- Movimientos en pesos o dólares (TRM oficial) y presupuestos mensuales.
- Categorías propias e informes de gastos por categoría y periodo.
- Movimientos fijos que se registran solos cada mes y cálculo de cuánto puedes gastar.
- Tarjetas débito, recargables y de crédito: corte, fecha de pago, cuotas con o sin interés, pagos y recargas.
- Objetivos de ahorro, libreta de deudas y simulador de avances y préstamos.

## Desarrollo

Con Herd, abre http://finanzas-app.test.

    cargo test
    cargo clippy --all-targets
    bun run check && bun run types:check && bun run test
    laravel migrate

## Usarla en el iPhone

    scripts/mac.sh red                              # misma Wi-Fi, sin cifrar
    scripts/mac.sh https://tu-mac.tu-red.ts.net     # con Tailscale

Después de cualquier cambio, detén el script y ejecútalo de nuevo.

## Contraseña

Se cambia en el menú **Contraseña**. Si la olvidaste: `scripts/cambiar-clave.sh`.

## Copias de seguridad

    scripts/backup.sh    # copia ahora a iCloud Drive (conserva las últimas 30)

`scripts/mac.sh` también la hace al arrancar y cada 24 horas mientras está corriendo. macOS no deja que una tarea programada lea la carpeta Documentos, así que sin el script corriendo no hay copias automáticas.

Para restaurar, detén la app y reemplaza `storage/app/database.sqlite` por una de las copias.

## Fuentes externas

datos.gov.co (Superintendencia Financiera): TRM, tasas promedio por banco y tope de usura.

Los iconos de bancos son iniciales sobre un color, y los de franquicias son dibujos simplificados; no son los logos oficiales.
