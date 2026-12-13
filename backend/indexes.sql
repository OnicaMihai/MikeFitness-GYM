-- Indecși B-Tree pentru optimizarea interogărilor JOIN, WHERE și ORDER BY
CREATE INDEX IF NOT EXISTS idx_users_rol_id ON users(rol_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_client_id ON subscriptions(client_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_classes_trainer_id ON fitness_classes(trainer_id);
CREATE INDEX IF NOT EXISTS idx_classes_data_ora ON fitness_classes(data_ora);
CREATE INDEX IF NOT EXISTS idx_bookings_client_id ON bookings(client_id);
CREATE INDEX IF NOT EXISTS idx_bookings_class_id ON bookings(class_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);