-- ================================================
-- Campus-ERP: Transport Module Schema
-- Run this in Supabase SQL Editor
-- ================================================

-- 1. Routes Table
-- Stores static route information (Bus No, Driver, Stops)
CREATE TABLE IF NOT EXISTS transport_routes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    route_name TEXT NOT NULL, -- e.g., "Route 5 - North City"
    bus_number TEXT NOT NULL, -- e.g., "TN-01-AB-1234"
    driver_name TEXT NOT NULL,
    driver_phone TEXT,
    stops JSONB DEFAULT '[]'::jsonb, -- Array of {name, lat, lng, time}
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Live Bus Locations Table
-- Stores Real-time location updates from the Driver App
CREATE TABLE IF NOT EXISTS bus_locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    route_id UUID REFERENCES transport_routes(id) ON DELETE CASCADE,
    latitude FLOAT NOT NULL,
    longitude FLOAT NOT NULL,
    speed FLOAT DEFAULT 0,
    heading FLOAT DEFAULT 0,
    status TEXT CHECK (status IN ('MOVING', 'STOPPED', 'OFFLINE', 'APPROXIMATE')),
    last_updated TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(route_id) -- Ensures 1:1, only one active location row per route
);

-- Ensure raw data is available in real-time updates
ALTER TABLE bus_locations REPLICA IDENTITY FULL;


-- 3. Enable Row Level Security (RLS)
ALTER TABLE transport_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE bus_locations ENABLE ROW LEVEL SECURITY;

-- 4. Policies

-- Policy: Public Read Access (Everyone can see routes and bus locations)
CREATE POLICY "Public read routes" ON transport_routes FOR SELECT USING (true);
CREATE POLICY "Public read locations" ON bus_locations FOR SELECT USING (true);

-- Policy: Admin & Staff Manage Routes
CREATE POLICY "Admin manage routes" ON transport_routes FOR ALL 
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('ADMIN', 'STAFF')));

-- Policy: Admin & Staff Update Locations (Drivers are Staff)
CREATE POLICY "Staff & Driver update location" ON bus_locations FOR ALL 
USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('ADMIN', 'STAFF', 'DRIVER')));

-- Add transport_route_id to profiles (MANUAL EXECUTION REQUIRED)
-- ALTER TABLE profiles ADD COLUMN IF NOT EXISTS transport_route_id UUID REFERENCES transport_routes(id) ON DELETE SET NULL;
-- CREATE INDEX IF NOT EXISTS idx_profiles_transport_route_id ON profiles(transport_route_id);

-- 5. Enable Realtime Broadcast
-- Crucial for the Live Map to work
ALTER PUBLICATION supabase_realtime ADD TABLE bus_locations;

-- 6. Grant Permissions
GRANT ALL ON transport_routes TO authenticated;
GRANT ALL ON bus_locations TO authenticated;
