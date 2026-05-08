module.exports = {
  apps: [
    {
      name: 'dreamland-shop',
      // Шлях до бінарника Next.js для запуску у продакшені
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000',
      // Режим запуску: 'fork' оптимальний для баз SQLite, оскільки запобігає блокуванню файлу БД (.db)
      exec_mode: 'fork',
      instances: 1,
      // Автоматичний перезапуск у разі неочікуваного збою додатку
      autorestart: true,
      // Перезапуск у разі витоку пам'яті (додаток перезапуститься, якщо перевищить 400МБ)
      max_memory_restart: '400M',
      watch: false,
      // Налаштування логування
      error_file: './logs/pm2_error.log',
      out_file: './logs/pm2_out.log',
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      }
    }
  ]
};
