import os
import logging
from logging.handlers import TimedRotatingFileHandler
from flask_login import current_user
from datetime import datetime

def setup_logger(app):
    """Налаштування логера для запису дій користувачів"""
    log_dir = os.path.join(app.root_path, 'logs')
    if not os.path.exists(log_dir):
        os.makedirs(log_dir)

    log_file = os.path.join(log_dir, 'actions.log')
    
    # TimedRotatingFileHandler: 
    # when='D' (щодня), backupCount=7 (зберігати 7 файлів)
    handler = TimedRotatingFileHandler(
        log_file, 
        when='D', 
        interval=1, 
        backupCount=7,
        encoding='utf-8'
    )
    
    # Формат запису: [Дата Час] РІВЕНЬ: КОРИСТУВАЧ - ДІЯ: ДЕТАЛІ
    formatter = logging.Formatter('[%(asctime)s] %(levelname)s: %(message)s', datefmt='%Y-%m-%d %H:%M:%S')
    handler.setFormatter(formatter)
    
    logger = logging.getLogger('action_logger')
    logger.setLevel(logging.INFO)
    logger.addHandler(handler)
    
    # Додаємо вивід у термінал (StreamHandler)
    console_handler = logging.StreamHandler()
    console_handler.setFormatter(formatter)
    logger.addHandler(console_handler)
    
    # Вимикаємо передачу логів батьківським об'єктам (щоб не дублювати в консоль Flask)
    logger.propagate = False
    
    app.logger.info("Система логування дій ініціалізована (ротація 7 днів + термінал)")

def log_action(action, details=None, level='info'):
    """Функція для логування дії поточного користувача"""
    try:
        logger = logging.getLogger('action_logger')
        
        username = "Гість"
        try:
            if current_user and current_user.is_authenticated:
                username = current_user.username
        except:
            pass
            
        log_msg = f"{username} - {action}"
        if details:
            log_msg += f": {details}"
            
        if level.lower() == 'error':
            logger.error(log_msg)
        elif level.lower() == 'warning':
            logger.warning(log_msg)
        else:
            logger.info(log_msg)
    except Exception as e:
        # Логування ніколи не повинно зупиняти роботу основної програми
        print(f"Критична помилка логування: {e}")
