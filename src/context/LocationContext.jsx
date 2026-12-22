import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  DEFAULT_LOCATION_ID,
  fetchDeliveryLocations,
  getLocationById,
  getShippingCost,
  matchLocationFromText,
} from "../lib/locations";
import { safeDetectDeliveryLocation } from "../lib/geolocation";
import { API } from "../lib/api";
import { getCurrentUser } from "../lib/user";

const LOCATION_KEY = "deliveryLocation";
const ADDRESSES_KEY = "deliveryAddresses";
const SELECTED_ADDRESS_KEY = "selectedAddressId";

const LocationContext = createContext();

const loadAddresses = () => {
  try {
    const stored = localStorage.getItem(ADDRESSES_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const createAddressId = () =>
  globalThis.crypto?.randomUUID?.() ?? `addr-${Date.now()}`;

const serverToLocalAddress = (address, locations) => {
  const matched = matchLocationFromText(
    {
      cityArea: address.cityArea || "",
      governorate: address.governorate || "",
    },
    locations,
  );
  return {
    id: address._id || address.id || createAddressId(),
    serverId: address._id,
    country: address.country || "Egypt",
    fullName: address.fullName || "",
    mobile: address.mobile || "",
    street: address.street || "",
    building: address.building || "",
    cityArea: address.cityArea || "",
    district: address.district || matched.name || "",
    governorate: address.governorate || matched.governorate || "",
    landmark: address.landmark || "",
    addressType: address.addressType || "home",
    isDefault: Boolean(address.isDefault),
    locationId: matched.id,
    createdAt: address.createdAt || new Date().toISOString(),
  };
};

const toServerAddressPayload = (address) => ({
  fullName: address.fullName,
  mobile: address.mobile,
  street: address.street,
  building: address.building || "",
  cityArea: address.cityArea,
  district: address.district || "",
  governorate: address.governorate,
  landmark: address.landmark || "",
  addressType: address.addressType === "office" ? "office" : "home",
  isDefault: Boolean(address.isDefault),
});

export const LocationProvider = ({ children }) => {
  const [locations, setLocations] = useState([]);
  const [locationsReady, setLocationsReady] = useState(false);
  const [locationId, setLocationId] = useState(() => {
    const stored = localStorage.getItem(LOCATION_KEY);
    return stored || DEFAULT_LOCATION_ID;
  });
  const [addresses, setAddresses] = useState(loadAddresses);
  const [selectedAddressId, setSelectedAddressId] = useState(
    () => localStorage.getItem(SELECTED_ADDRESS_KEY) || null,
  );
  const [geoDetecting, setGeoDetecting] = useState(false);
  const [geoError, setGeoError] = useState(null);
  const [geoSuggestedAddress, setGeoSuggestedAddress] = useState(null);

  const locationsRef = useRef(locations);
  const syncedUserRef = useRef(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    locationsRef.current = locations;
  }, [locations]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fallbackLocation =
    getLocationById(DEFAULT_LOCATION_ID, locations) ??
    getLocationById(DEFAULT_LOCATION_ID);

  const location = getLocationById(locationId, locations) ?? fallbackLocation;
  const selectedAddress =
    addresses.find((address) => address.id === selectedAddressId) ?? null;

  useEffect(() => {
    fetchDeliveryLocations()
      .then((data) => {
        setLocations(data);
        setLocationId((currentId) =>
          getLocationById(currentId, data) ? currentId : DEFAULT_LOCATION_ID,
        );
      })
      .finally(() => setLocationsReady(true));
  }, []);

  useEffect(() => {
    localStorage.setItem(LOCATION_KEY, locationId);
    window.dispatchEvent(new Event("location:changed"));
  }, [locationId]);

  useEffect(() => {
    localStorage.setItem(ADDRESSES_KEY, JSON.stringify(addresses));
  }, [addresses]);

  useEffect(() => {
    if (selectedAddressId) {
      localStorage.setItem(SELECTED_ADDRESS_KEY, selectedAddressId);
    } else {
      localStorage.removeItem(SELECTED_ADDRESS_KEY);
    }
  }, [selectedAddressId]);

  // Sync saved addresses with the backend for signed-in users.
  useEffect(() => {
    const syncAddresses = async () => {
      const user = getCurrentUser();
      if (!user) {
        syncedUserRef.current = null;
        return;
      }
      if (syncedUserRef.current === user._id) return;
      syncedUserRef.current = user._id;

      // Upload any guest addresses created before signing in.
      const localAddresses = loadAddresses().filter(
        (address) => !address.serverId,
      );
      for (const address of localAddresses) {
        try {
          await API.post("/addresses", toServerAddressPayload(address));
        } catch {
          // Best effort: keep the local address if the server rejects it.
        }
      }

      try {
        const { data } = await API.get("/addresses");
        if (!mountedRef.current || !Array.isArray(data)) return;
        const mapped = data.map((address) =>
          serverToLocalAddress(address, locationsRef.current),
        );
        setAddresses(mapped);

        const defaultAddress =
          mapped.find((address) => address.isDefault) || mapped[0];
        setSelectedAddressId((currentId) => {
          if (currentId && mapped.some((address) => address.id === currentId)) {
            return currentId;
          }
          if (defaultAddress) {
            setLocationId(defaultAddress.locationId);
            return defaultAddress.id;
          }
          return null;
        });
      } catch {
        // Guest/local addresses remain usable while offline.
      }
    };

    syncAddresses();
    window.addEventListener("auth:changed", syncAddresses);
    return () => window.removeEventListener("auth:changed", syncAddresses);
  }, []);

  const setLocation = useCallback(
    (id) => {
      if (getLocationById(id, locations)) {
        setLocationId(id);
      }
    },
    [locations],
  );

  const detectLocation = useCallback(async () => {
    setGeoDetecting(true);
    setGeoError(null);

    const result = await safeDetectDeliveryLocation();

    setGeoDetecting(false);

    if (!result.success) {
      setGeoError(result.error);
      return null;
    }

    setLocationId(result.data.locationId);
    setGeoSuggestedAddress(result.data.suggestedAddress ?? null);
    return result.data;
  }, []);

  const addAddress = useCallback((addressInput) => {
    const matchedLocation = matchLocationFromText(
      {
        cityArea: addressInput.cityArea,
        governorate: addressInput.governorate,
      },
      locationsRef.current,
    );

    const newAddress = {
      id: createAddressId(),
      country: addressInput.country || "Egypt",
      fullName: addressInput.fullName.trim(),
      mobile: addressInput.mobile.trim(),
      street: addressInput.street.trim(),
      building: addressInput.building.trim(),
      cityArea: addressInput.cityArea.trim(),
      district: addressInput.district.trim(),
      governorate: addressInput.governorate.trim(),
      landmark: addressInput.landmark.trim(),
      addressType: addressInput.addressType,
      isDefault: Boolean(addressInput.isDefault),
      locationId: matchedLocation.id,
      createdAt: new Date().toISOString(),
    };

    setAddresses((prev) => {
      const withoutOldDefault = addressInput.isDefault
        ? prev.map((address) => ({ ...address, isDefault: false }))
        : prev;
      return [...withoutOldDefault, newAddress];
    });

    setSelectedAddressId(newAddress.id);
    setLocationId(matchedLocation.id);
    setGeoSuggestedAddress(null);

    if (getCurrentUser()) {
      API.post("/addresses", toServerAddressPayload(newAddress))
        .then(({ data }) => {
          if (!mountedRef.current || !data) return;
          const synced = serverToLocalAddress(data, locationsRef.current);
          setAddresses((prev) =>
            prev.map((address) =>
              address.id === newAddress.id ? synced : address,
            ),
          );
          setSelectedAddressId((currentId) =>
            currentId === newAddress.id ? synced.id : currentId,
          );
        })
        .catch(() => {
          // Address stays saved locally; it will sync on next sign-in.
        });
    }

    return newAddress;
  }, []);

  const selectAddress = useCallback(
    (id) => {
      const address = addresses.find((item) => item.id === id);
      if (!address) return;
      setSelectedAddressId(id);
      setLocationId(address.locationId);
    },
    [addresses],
  );

  const serverAddressId = (address) => {
    if (!address) return null;
    if (address.serverId) return address.serverId;
    return /^[a-f\d]{24}$/i.test(String(address.id || "")) ? address.id : null;
  };

  const removeAddress = useCallback(
    (id) => {
      const target = addresses.find((address) => address.id === id);
      if (!target) return;
      const remaining = addresses.filter((address) => address.id !== id);
      setAddresses(remaining);
      if (selectedAddressId === id) {
        const fallback = remaining[0] || null;
        setSelectedAddressId(fallback?.id ?? null);
        if (fallback?.locationId) setLocationId(fallback.locationId);
      }
      const remoteId = serverAddressId(target);
      if (remoteId && getCurrentUser()) {
        API.delete(`/addresses/${remoteId}`).catch(() => {
          // Local list already updated; a refresh will reconcile with the server.
        });
      }
    },
    [addresses, selectedAddressId],
  );

  const setDefaultAddress = useCallback(
    (id) => {
      const target = addresses.find((address) => address.id === id);
      if (!target) return;
      setAddresses((prev) =>
        prev.map((address) => ({ ...address, isDefault: address.id === id })),
      );
      setSelectedAddressId(id);
      setLocationId(target.locationId);
      const remoteId = serverAddressId(target);
      if (remoteId && getCurrentUser()) {
        API.put(
          `/addresses/${remoteId}`,
          toServerAddressPayload({ ...target, isDefault: true }),
        ).catch(() => {
          // The choice stays selected locally until the next sync.
        });
      }
    },
    [addresses],
  );

  const calculateShipping = useCallback(
    (subtotal) => getShippingCost(location, subtotal),
    [location],
  );

  return (
    <LocationContext.Provider
      value={{
        location,
        locationId,
        locations,
        locationsReady,
        setLocation,
        addresses,
        selectedAddress,
        selectedAddressId,
        addAddress,
        selectAddress,
        removeAddress,
        setDefaultAddress,
        calculateShipping,
        detectLocation,
        geoDetecting,
        geoError,
        geoSuggestedAddress,
        clearGeoError: () => setGeoError(null),
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useDeliveryLocation = () => {
  const context = useContext(LocationContext);
  if (!context) {
    throw new Error(
      "useDeliveryLocation must be used within a LocationProvider",
    );
  }
  return context;
};
