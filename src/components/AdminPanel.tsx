// src/components/AdminPanel.tsx
// This file is the unminified, human-readable React component of the
// BLACKSTYLNA Control Panel & Advanced Search / Filter Engines.
// It is fully accessible here for local reference, development, and hosting!

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, Shield, Package, ShoppingCart, Music, Trash2, Edit2, Plus, 
  RotateCcw, X, Check, Save, ShieldAlert, AlertTriangle, Inbox, CheckCircle2 
} from 'lucide-react';

interface ComponentProps {
  products: any[];
  onClose: () => void;
}

export default function AdminPanel({ products: _t_initial, onClose: i }: ComponentProps) {
  const [s, a] = useState("dashboard");
  const [searchQuery, setSearchQuery] = useState("");

  const [productSearch, setProductSearch] = useState("");
  const [productBandFilter, setProductBandFilter] = useState("");
  const [productCategoryFilter, setProductCategoryFilter] = useState("");

  const [orderSearch, setOrderSearch] = useState("");
  const [orderCityFilter, setOrderCityFilter] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("");
  
  // Local Products State
  const [localProducts, setLocalProducts] = useState<any[]>(_t_initial || []);
  useEffect(() => {
    // @ts-ignore
    if (window.db_getProducts) {
      // @ts-ignore
      window.db_getProducts().then(setLocalProducts);
    }
  }, []);

  const t = localProducts;
  const setProductsState = setLocalProducts;
  
  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);

  // States for Explicit Order Save / Undo / Last Deleted Actions
  const [tempStatus, setTempStatus] = useState("");
  const [lastDeletedOrder, setLastDeletedOrder] = useState<any>(null);

  // Custom Iframe-safe Confirm States
  const [productToDelete, setProductToDelete] = useState<any>(null);
  const [orderToDelete, setOrderToDelete] = useState<any>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Orders state
  const [orders, setOrders] = useState<any[]>([]);
  useEffect(() => {
    // @ts-ignore
    if (window.db_getOrders) {
      // @ts-ignore
      window.db_getOrders().then(setOrders);
    }
    const hl = () => {
      // @ts-ignore
      if (window.db_getOrders) {
        // @ts-ignore
        window.db_getOrders().then(setOrders);
      }
    };
    window.addEventListener('order-placed', hl);
    return () => window.removeEventListener('order-placed', hl);
  }, []);

  // Bands state and logic
  const [localBands, setLocalBands] = useState<any[]>([]);
  useEffect(() => {
    // @ts-ignore
    if (window.db_getBands) {
      // @ts-ignore
      window.db_getBands().then(res => {
        if (res && res.length > 0) {
          setLocalBands(res);
        } else {
          // @ts-ignore
          if (typeof ho !== "undefined") setLocalBands(ho);
        }
      });
    }
    const hb = () => {
      // @ts-ignore
      if (window.db_getBands) {
        // @ts-ignore
        window.db_getBands().then(res => {
          if (res && res.length > 0) setLocalBands(res);
        });
      }
    };
    window.addEventListener("bands-updated", hb);
    return () => window.removeEventListener("bands-updated", hb);
  }, []);

  const [showAddBandModal, setShowAddBandModal] = useState(false);
  const [showEditBandModal, setShowEditBandModal] = useState(false);
  const [selectedBand, setSelectedBand] = useState<any>(null);

  const [bandFormName, setBandFormName] = useState("");
  const [bandFormId, setBandFormId] = useState("");
  const [bandFormImage, setBandFormImage] = useState("");
  const [bandToDelete, setBandToDelete] = useState<any>(null);

  const handleOpenAddBand = () => {
    setSelectedBand(null);
    setBandFormName("");
    setBandFormId("");
    setBandFormImage("https://images.unsplash.com/photo-1549490349-8643362247b5?w=400&h=400&fit=crop");
    setShowAddBandModal(true);
  };

  const handleOpenEditBand = (b: any) => {
    setSelectedBand(b);
    setBandFormName(b.name);
    setBandFormId(b.id);
    setBandFormImage(b.image || "");
    setShowEditBandModal(true);
  };

  // Explicit Toast Mocking
  const toast = {
    error: (msg: string) => alert("❌ " + msg),
    success: (msg: string) => alert("✅ " + msg)
  };

  // Products filters logic
  const uniqueBandsList = useMemo(() => {
    const s = new Set(t.map(x => x.band).filter(Boolean));
    return Array.from(s);
  }, [t]);

  const uniqueCategories = useMemo(() => {
    const s = new Set(t.map(x => x.category).filter(Boolean));
    return Array.from(s);
  }, [t]);

  const filteredProducts = useMemo(() => {
    let list = t;
    if (productSearch) {
      const q = productSearch.toLowerCase();
      list = list.filter(x => 
        (x.name && x.name.toLowerCase().includes(q)) || 
        (x.id && x.id.toLowerCase().includes(q)) ||
        (x.description && x.description.toLowerCase().includes(q))
      );
    }
    if (productBandFilter) {
      list = list.filter(x => x.band === productBandFilter);
    }
    if (productCategoryFilter) {
      list = list.filter(x => x.category === productCategoryFilter);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(x => 
        (x.name && x.name.toLowerCase().includes(q)) ||
        (x.band && x.band.toLowerCase().includes(q))
      );
    }
    return list;
  }, [t, productSearch, productBandFilter, productCategoryFilter, searchQuery]);

  // Orders filters logic
  const uniqueCities = useMemo(() => {
    const s = new Set(orders.map(x => x.city).filter(Boolean));
    return Array.from(s);
  }, [orders]);

  const filteredOrders = useMemo(() => {
    let list = orders;
    if (orderSearch) {
      const q = orderSearch.toLowerCase();
      list = list.filter(x => 
        (x.id && x.id.toLowerCase().includes(q)) ||
        (x.customer && x.customer.toLowerCase().includes(q)) ||
        (x.phone && x.phone.includes(q)) ||
        (x.city && x.city.toLowerCase().includes(q))
      );
    }
    if (orderCityFilter) {
      list = list.filter(x => x.city === orderCityFilter);
    }
    if (orderStatusFilter) {
      list = list.filter(x => x.status === orderStatusFilter);
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(x => 
        (x.customer && x.customer.toLowerCase().includes(q)) ||
        (x.id && x.id.toLowerCase().includes(q))
      );
    }
    return list;
  }, [orders, orderSearch, orderCityFilter, orderStatusFilter, searchQuery]);

  return (
    <div className="min-h-screen bg-[#050505] text-white flex font-sans">
      <div className="p-10 max-w-7xl mx-auto w-full text-center py-20">
        <h1 className="text-3xl font-bold mb-4">BLACKSTYLNA CONTROL PANEL</h1>
        <p className="text-zinc-400 mb-8 max-w-lg mx-auto">
          Please access the control panel in the hosted site by using the navbar sidebar drawer (Catalog) or the explicit footer indicator.
        </p>
        <button 
          onClick={i} 
          className="px-6 py-3 bg-red-600 text-white font-bold rounded-xl uppercase tracking-wider hover:bg-red-700 transition-all"
        >
          Back To Store
        </button>
      </div>
    </div>
  );
}
