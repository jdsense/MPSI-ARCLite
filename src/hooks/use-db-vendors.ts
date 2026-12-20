"use client";

import { useState, useEffect, useCallback } from "react";
import { cleanVendorName } from "@/lib/project-store";

export type VendorTypeCode = "CUSTOMER" | "MOLD" | "MASS" | "BOTH";

export interface DbVendorItem {
  id: string;
  seqId: number;
  vendorCode: string;
  companyName: string;
  name: string; // cleanVendorName 정제 회사명
  category: string;
  vendorType: VendorTypeCode;
  bizRegNo?: string;
  managerName?: string;
  telNo?: string;
  bizItem?: string;
}

export function useDbVendors() {
  const [allVendors, setAllVendors] = useState<DbVendorItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const reload = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/v1/basic-info/vendors?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        const mapped: DbVendorItem[] = json.data.map((v: any) => {
          const cleaned = cleanVendorName(v.companyName) || v.companyName || "";
          const vType: VendorTypeCode =
            v.vendorType === "CUSTOMER" ||
            v.vendorType === "MOLD" ||
            v.vendorType === "MASS" ||
            v.vendorType === "BOTH"
              ? v.vendorType
              : v.category === "고객사"
              ? "CUSTOMER"
              : v.category === "금형 협력사"
              ? "MOLD"
              : v.category === "양산 협력사"
              ? "MASS"
              : "BOTH";
          return {
            id: String(v.vendorCode || v.id || cleaned),
            seqId: Number(v.id || 0),
            vendorCode: String(v.vendorCode || ""),
            companyName: String(v.companyName || ""),
            name: cleaned,
            category: String(v.category || ""),
            vendorType: vType,
            bizRegNo: v.bizRegNo || "",
            managerName: v.managerName || "",
            telNo: v.telNo || "",
            bizItem: v.bizItem || "",
          };
        });
        setAllVendors(mapped);
      }
    } catch (err) {
      console.warn("[useDbVendors] failed to fetch vendors:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const dedupeByName = (list: DbVendorItem[]): DbVendorItem[] => {
    const map = new Map<string, DbVendorItem>();
    for (const item of list) {
      if (item.name && !map.has(item.name)) {
        map.set(item.name, item);
      }
    }
    return Array.from(map.values());
  };

  const moldVendors = dedupeByName(
    allVendors.filter((v) => v.vendorType === "MOLD" || v.vendorType === "BOTH")
  );
  const massVendors = dedupeByName(
    allVendors.filter((v) => v.vendorType === "MASS" || v.vendorType === "BOTH")
  );
  const suppliers = dedupeByName(
    allVendors.filter((v) => v.vendorType !== "CUSTOMER")
  );

  return {
    allVendors,
    moldVendors,
    massVendors,
    suppliers,
    isLoading,
    reload,
  };
}
