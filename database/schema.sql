CREATE DATABASE IF NOT EXISTS fleetflow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE fleetflow;

CREATE TABLE IF NOT EXISTS vehiculos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  matricula VARCHAR(20) NOT NULL UNIQUE,
  modelo VARCHAR(100) NOT NULL,
  kilometros INT NOT NULL DEFAULT 0,
  estado ENUM('activo', 'en_taller', 'baja') NOT NULL DEFAULT 'activo',
  coste_acumulado DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_km_positivos CHECK (kilometros >= 0),
  CONSTRAINT chk_coste_positivo CHECK (coste_acumulado >= 0)
);

CREATE TABLE IF NOT EXISTS mantenimientos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vehiculo_id INT NOT NULL,
  tipo ENUM('itv', 'aceite', 'ruedas', 'averia') NOT NULL,
  descripcion VARCHAR(255) NOT NULL,
  coste DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  deja_en_taller TINYINT(1) NOT NULL DEFAULT 0,
  fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_mant_vehiculo FOREIGN KEY (vehiculo_id) REFERENCES vehiculos(id) ON DELETE CASCADE,
  CONSTRAINT chk_mant_coste CHECK (coste >= 0)
);

DELIMITER //

CREATE TRIGGER trg_after_insert_mantenimiento
AFTER INSERT ON mantenimientos
FOR EACH ROW
BEGIN
  UPDATE vehiculos
  SET
    coste_acumulado = coste_acumulado + NEW.coste,
    estado = CASE
      WHEN NEW.deja_en_taller = 1 THEN 'en_taller'
      ELSE estado
    END
  WHERE id = NEW.vehiculo_id;
END//

DELIMITER ;

-- Datos de prueba iniciales
INSERT INTO vehiculos (matricula, modelo, kilometros, estado, coste_acumulado)
VALUES
  ('1234ABC', 'Renault Kangoo', 84500, 'activo', 0.00),
  ('5678DEF', 'Peugeot Partner', 112300, 'activo', 0.00);