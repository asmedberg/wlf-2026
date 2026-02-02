"use client";
import { createContext, useState, useContext, useCallback } from "react";

const LocationContext = createContext({
  locationStatus: "checking",
  userLocation: null,
  isInPortland: false,
  checkLocation: () => {}
});

export const useLocation = () => useContext(LocationContext);

const PORTLAND_CENTER = { lat: 45.5152, lng: -122.6784 };
const ALLOWED_RADIUS_KM = 50;

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(degrees) {
  return degrees * (Math.PI / 180);
}

export function LocationProvider({ children }) {
  const [locationStatus, setLocationStatus] = useState("checking");
  const [userLocation, setUserLocation] = useState(null);

  const checkLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationStatus("denied");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      position => {
        const { latitude, longitude } = position.coords;
        setUserLocation({ lat: latitude, lng: longitude });

        const distance = calculateDistance(latitude, longitude, PORTLAND_CENTER.lat, PORTLAND_CENTER.lng);

        if (distance <= ALLOWED_RADIUS_KM) {
          setLocationStatus("allowed");
        } else {
          setLocationStatus("outside");
        }
      },
      error => {
        console.log("Geolocation denied or unavailable:", error);
        setLocationStatus("denied");
      },
      {
        enableHighAccuracy: true,
        timeout: 60000, // user has 1 minute (60000 ms) to allow
        maximumAge: 300000 // cache the position for 5 minutes
      }
    );
  }, []);

  if (locationStatus === "checking" && typeof window !== "undefined") {
    checkLocation();
  }

  const isInPortland = locationStatus === "allowed";

  return (
    <LocationContext.Provider
      value={{
        locationStatus,
        userLocation,
        isInPortland,
        checkLocation
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}
