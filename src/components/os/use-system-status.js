"use client";

import { useEffect, useState } from "react";

/**
 * Real battery level where the browser exposes it (Battery Status API —
 * Chrome and friends). Safari withholds it for privacy, so `null` means
 * "unknown, draw the default full battery".
 */
export function useBattery() {
  const [battery, setBattery] = useState(null);

  useEffect(() => {
    if (!navigator.getBattery) return;
    let device;
    const update = () =>
      setBattery({ level: device.level, charging: device.charging });
    navigator.getBattery().then((b) => {
      device = b;
      update();
      b.addEventListener("levelchange", update);
      b.addEventListener("chargingchange", update);
    });
    return () => {
      device?.removeEventListener("levelchange", update);
      device?.removeEventListener("chargingchange", update);
    };
  }, []);

  return battery;
}

/**
 * Signal bars from the Network Information API's effective connection
 * type. True radio strength isn't exposed to the web; this is the honest
 * approximation, defaulting to full bars where unsupported.
 */
const BARS_BY_TYPE = { "slow-2g": 1, "2g": 2, "3g": 3, "4g": 4 };

export function useSignalBars() {
  const [bars, setBars] = useState(4);

  useEffect(() => {
    const connection = navigator.connection;
    if (!connection) return;
    const update = () =>
      setBars(navigator.onLine ? (BARS_BY_TYPE[connection.effectiveType] ?? 4) : 0);
    update();
    connection.addEventListener("change", update);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      connection.removeEventListener("change", update);
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return bars;
}
