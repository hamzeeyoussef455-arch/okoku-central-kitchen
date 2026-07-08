import { useState, useEffect } from 'react';
import { supabase } from './lib/supabase';
import type {
  Item,
  Supplier,
  Purchase,
  Issue,
  Restaurant,
  Product,
  ProductionBatch,
  ProductionIngredient,
  PageType,
} from './types/database';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  ArrowUpCircle,
  Truck,
  ClipboardList,
  BarChart3,
  ChefHat,
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
  Printer,
  TrendingUp,
  TrendingDown,
  Factory,
  Building2,
  PieChart,
  Calendar,
  Download,
} from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function App() {
  const [currentPage, setCurrentPage] = useState<PageType>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
    }
    setInstallPrompt(null);
  };

  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'items' as const, label: 'Items', icon: Package },
    { id: 'purchases' as const, label: 'Purchases', icon: ShoppingCart },
    { id: 'products' as const, label: 'Products', icon: Factory },
    { id: 'production' as const, label: 'Production', icon: ChefHat },
    { id: 'issues' as const, label: 'Issues', icon: ArrowUpCircle },
    { id: 'restaurants' as const, label: 'Restaurants', icon: Building2 },
    { id: 'suppliers' as const, label: 'Suppliers', icon: Truck },
    { id: 'inventory' as const, label: 'Inventory', icon: ClipboardList },
    { id: 'consumption' as const, label: 'Consumption', icon: PieChart },
    { id: 'reports' as const, label: 'Reports', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside
        className={`${
          sidebarOpen ? 'w-64' : 'w-20'
        } bg-gradient-to-b from-slate-900 to-slate-800 text-white transition-all duration-300 flex flex-col fixed h-full z-50`}
      >
        <div className="p-4 flex items-center gap-3 border-b border-slate-700">
          <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <ChefHat className="w-6 h-6 text-white" />
          </div>
          {sidebarOpen && (
            <div className="overflow-hidden">
              <h1 className="font-bold text-lg leading-tight">KOKOU</h1>
              <p className="text-xs text-slate-400">Central Kitchen</p>
            </div>
          )}
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all ${
                  isActive
                    ? 'bg-amber-500 text-white'
                    : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {sidebarOpen && <span className="font-medium text-sm">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Install Button */}
        {installPrompt && !isInstalled && (
          <button
            onClick={handleInstall}
            className="mx-3 mb-3 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg font-medium flex items-center justify-center gap-2 transition-colors text-sm"
          >
            <Download className="w-4 h-4" />
            {sidebarOpen && <span>Install App</span>}
          </button>
        )}

        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-4 border-t border-slate-700 text-slate-400 hover:text-white transition-colors flex items-center justify-center"
        >
          <svg
            className={`w-5 h-5 transition-transform ${sidebarOpen ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>
      </aside>

      <main className={`flex-1 ${sidebarOpen ? 'ml-64' : 'ml-20'} transition-all duration-300`}>
        {currentPage === 'dashboard' && <DashboardPage />}
        {currentPage === 'items' && <ItemsPage />}
        {currentPage === 'purchases' && <PurchasesPage />}
        {currentPage === 'issues' && <IssuesPage />}
        {currentPage === 'products' && <ProductsPage />}
        {currentPage === 'production' && <ProductionPage />}
        {currentPage === 'restaurants' && <RestaurantsPage />}
        {currentPage === 'suppliers' && <SuppliersPage />}
        {currentPage === 'inventory' && <InventoryPage />}
        {currentPage === 'consumption' && <ConsumptionPage />}
        {currentPage === 'reports' && <ReportsPage />}
      </main>
    </div>
  );
}

function DashboardPage() {
  const [stats, setStats] = useState({
    totalItems: 0,
    totalProducts: 0,
    stockValue: 0,
    lowStockCount: 0,
    purchasesToday: 0,
    productionToday: 0,
  });
  const [lowStockItems, setLowStockItems] = useState<Item[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [recentPurchases, setRecentPurchases] = useState<Purchase[]>([]);
  const [recentIssues, setRecentIssues] = useState<Issue[]>([]);
  const [recentProduction, setRecentProduction] = useState<ProductionBatch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  async function loadDashboardData() {
    setLoading(true);
    try {
      const [itemsRes, productsRes, purchasesRes, issuesRes, productionRes] = await Promise.all([
        supabase.from('items').select('*, suppliers(*)'),
        supabase.from('products').select('*'),
        supabase.from('purchases').select('*, items(*), suppliers(*)').order('created_at', { ascending: false }).limit(5),
        supabase.from('issues').select('*, items(*), restaurants(*)').order('created_at', { ascending: false }).limit(5),
        supabase.from('production_batches').select('*, products(*)').order('created_at', { ascending: false }).limit(5),
      ]);

      const items = itemsRes.data || [];
      const products = productsRes.data || [];
      const purchases = purchasesRes.data || [];
      const issues = issuesRes.data || [];
      const production = productionRes.data || [];

      const totalItems = items.length;
      const totalProducts = products.length;
      const itemsValue = items.reduce((sum: number, item: Item) => sum + item.quantity * item.unit_price, 0);
      const productsValue = products.reduce((sum: number, prod: Product) => sum + prod.quantity * prod.unit_price, 0);
      const stockValue = itemsValue + productsValue;
      const lowStock = items.filter((item: Item) => item.quantity <= item.min_quantity);
      const lowStockProds = products.filter((prod: Product) => prod.quantity <= prod.min_quantity);
      const today = new Date().toISOString().split('T')[0];
      const purchasesToday = purchases.filter((p: Purchase) => p.purchase_date === today).length;
      const productionToday = production.filter((p: ProductionBatch) => p.production_date === today).length;

      setStats({
        totalItems,
        totalProducts,
        stockValue,
        lowStockCount: lowStock.length + lowStockProds.length,
        purchasesToday,
        productionToday,
      });
      setLowStockItems(lowStock);
      setLowStockProducts(lowStockProds);
      setRecentPurchases(purchases as Purchase[]);
      setRecentIssues(issues as Issue[]);
      setRecentProduction(production as ProductionBatch[]);
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  }

  const statCards = [
    { label: 'Total Items', value: stats.totalItems, icon: Package, color: 'bg-blue-500' },
    { label: 'Total Products', value: stats.totalProducts, icon: Factory, color: 'bg-violet-500' },
    { label: 'Stock Value (AOA)', value: `${stats.stockValue.toLocaleString()}`, icon: TrendingUp, color: 'bg-emerald-500' },
    { label: 'Low Stock', value: stats.lowStockCount, icon: AlertTriangle, color: 'bg-amber-500' },
    { label: 'Purchases Today', value: stats.purchasesToday, icon: ShoppingCart, color: 'bg-teal-500' },
    { label: 'Production Today', value: stats.productionToday, icon: ChefHat, color: 'bg-rose-500' },
  ];

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-slate-200 rounded w-1/4"></div>
          <div className="grid grid-cols-4 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-32 bg-slate-200 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500">Overview of KOKOU Central Kitchen</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">{stat.label}</p>
                  <p className="text-xl font-bold text-slate-900 mt-1">{stat.value}</p>
                </div>
                <div className={`${stat.color} p-2.5 rounded-lg`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {(lowStockItems.length > 0 || lowStockProducts.length > 0) && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-center gap-3 mb-3">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <h3 className="font-semibold text-amber-800">Low Stock Alert</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {lowStockItems.map((item) => (
              <div key={item.id} className="bg-white rounded-lg p-3 border border-amber-200">
                <p className="font-medium text-slate-900">{item.name}</p>
                <p className="text-sm text-slate-500">
                  {item.quantity} {item.unit} (min: {item.min_quantity})
                </p>
              </div>
            ))}
            {lowStockProducts.map((prod) => (
              <div key={prod.id} className="bg-white rounded-lg p-3 border border-amber-200">
                <p className="font-medium text-slate-900">{prod.name}</p>
                <p className="text-sm text-slate-500">
                  {prod.quantity} {prod.unit} (min: {prod.min_quantity})
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Recent Purchases</h3>
          {recentPurchases.length > 0 ? (
            <div className="space-y-3">
              {recentPurchases.slice(0, 4).map((purchase) => (
                <div key={purchase.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900 text-sm">{purchase.items?.name}</p>
                      <p className="text-xs text-slate-500">{purchase.purchase_date}</p>
                    </div>
                  </div>
                  <p className="font-semibold text-emerald-600 text-sm">+{purchase.quantity}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-center py-4 text-sm">No recent purchases</p>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Recent Issues</h3>
          {recentIssues.length > 0 ? (
            <div className="space-y-3">
              {recentIssues.slice(0, 4).map((issue) => (
                <div key={issue.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-rose-100 rounded-lg flex items-center justify-center">
                      <TrendingDown className="w-4 h-4 text-rose-600" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900 text-sm">{issue.items?.name}</p>
                      <p className="text-xs text-slate-500">{issue.restaurants?.name || issue.department || 'General'}</p>
                    </div>
                  </div>
                  <p className="font-semibold text-rose-600 text-sm">-{issue.quantity}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-center py-4 text-sm">No recent issues</p>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Recent Production</h3>
          {recentProduction.length > 0 ? (
            <div className="space-y-3">
              {recentProduction.slice(0, 4).map((batch) => (
                <div key={batch.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-violet-100 rounded-lg flex items-center justify-center">
                      <ChefHat className="w-4 h-4 text-violet-600" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900 text-sm">{batch.products?.name}</p>
                      <p className="text-xs text-slate-500">{batch.production_date}</p>
                    </div>
                  </div>
                  <p className="font-semibold text-violet-600 text-sm">{batch.quantity_produced} produced</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-center py-4 text-sm">No recent production</p>
          )}
        </div>
      </div>
    </div>
  );
}

function ItemsPage() {
  const [items, setItems] = useState<(Item & { suppliers?: Supplier | null })[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    unit: 'kg',
    unit_price: '',
    quantity: '',
    min_quantity: '10',
    supplier_id: '',
    category: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [itemsRes, suppliersRes] = await Promise.all([
        supabase.from('items').select('*, suppliers(*)').order('name'),
        supabase.from('suppliers').select('*').order('name'),
      ]);
      setItems(itemsRes.data || []);
      setSuppliers(suppliersRes.data || []);
    } catch (error) {
      console.error('Error loading items:', error);
    } finally {
      setLoading(false);
    }
  }

  const filteredItems = items.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.category?.toLowerCase().includes(search.toLowerCase())
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const data = {
      name: formData.name,
      description: formData.description || null,
      unit: formData.unit,
      unit_price: parseFloat(formData.unit_price) || 0,
      quantity: parseFloat(formData.quantity) || 0,
      min_quantity: parseFloat(formData.min_quantity) || 10,
      supplier_id: formData.supplier_id || null,
      category: formData.category || null,
    };

    try {
      if (editingItem) {
        await supabase.from('items').update(data).eq('id', editingItem.id);
      } else {
        await supabase.from('items').insert(data);
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving item:', error);
    }
  }

  async function handleDelete(id: string) {
    if (confirm('Are you sure you want to delete this item?')) {
      try {
        await supabase.from('items').delete().eq('id', id);
        loadData();
      } catch (error) {
        console.error('Error deleting item:', error);
      }
    }
  }

  function openEditModal(item: Item) {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description || '',
      unit: item.unit,
      unit_price: item.unit_price.toString(),
      quantity: item.quantity.toString(),
      min_quantity: item.min_quantity.toString(),
      supplier_id: item.supplier_id || '',
      category: item.category || '',
    });
    setShowModal(true);
  }

  function resetForm() {
    setFormData({
      name: '',
      description: '',
      unit: 'kg',
      unit_price: '',
      quantity: '',
      min_quantity: '10',
      supplier_id: '',
      category: '',
    });
    setEditingItem(null);
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Items</h1>
          <p className="text-slate-500">Raw materials and purchased ingredients</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Item
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search items..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Name</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Category</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Unit</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Price (AOA)</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Qty</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Supplier</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredItems.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-slate-900">{item.name}</p>
                        {item.description && <p className="text-sm text-slate-500">{item.description}</p>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{item.category || '-'}</td>
                    <td className="px-4 py-3 text-slate-600">{item.unit}</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">{item.unit_price.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`font-medium ${item.quantity <= item.min_quantity ? 'text-red-600' : 'text-slate-900'}`}>
                        {item.quantity}
                      </span>
                      {item.quantity <= item.min_quantity && (
                        <span className="ml-2 text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded">Low</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{item.suppliers?.name || '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEditModal(item)} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                          <Pencil className="w-4 h-4 text-slate-500" />
                        </button>
                        <button onClick={() => handleDelete(item.id)} className="p-2 hover:bg-red-50 rounded-lg transition-colors">
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <Modal title={editingItem ? 'Edit Item' : 'Add New Item'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Name *" required value={formData.name} onChange={(v) => setFormData({ ...formData, name: v })} />
            <Input label="Description" value={formData.description} onChange={(v) => setFormData({ ...formData, description: v })} />
            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Unit *"
                value={formData.unit}
                onChange={(v) => setFormData({ ...formData, unit: v })}
                options={[
                  { value: 'kg', label: 'kg' },
                  { value: 'g', label: 'g' },
                  { value: 'L', label: 'L' },
                  { value: 'ml', label: 'ml' },
                  { value: 'pcs', label: 'pcs' },
                  { value: 'box', label: 'box' },
                  { value: 'pack', label: 'pack' },
                  { value: 'crate', label: 'crate (كراتين)' },
                ]}
              />
              <Input label="Category" value={formData.category} onChange={(v) => setFormData({ ...formData, category: v })} placeholder="e.g., Vegetables, Meat, Drinks" />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Input label="Unit Price (AOA) *" type="number" required value={formData.unit_price} onChange={(v) => setFormData({ ...formData, unit_price: v })} />
              <Input label="Quantity *" type="number" required value={formData.quantity} onChange={(v) => setFormData({ ...formData, quantity: v })} />
              <Input label="Min Qty Alert *" type="number" required value={formData.min_quantity} onChange={(v) => setFormData({ ...formData, min_quantity: v })} />
            </div>
            <Select
              label="Supplier"
              value={formData.supplier_id}
              onChange={(v) => setFormData({ ...formData, supplier_id: v })}
              options={[{ value: '', label: 'Select supplier' }, ...suppliers.map((s) => ({ value: s.id, label: s.name }))]}
            />
            <div className="flex justify-end gap-3 pt-4">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg font-medium transition-colors">{editingItem ? 'Update' : 'Create'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function PurchasesPage() {
  const [purchases, setPurchases] = useState<(Purchase & { items?: Item; suppliers?: Supplier | null })[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
  const [formData, setFormData] = useState({
    item_id: '',
    supplier_id: '',
    quantity: '',
    unit_price: '',
    purchase_date: new Date().toISOString().split('T')[0],
    invoice_number: '',
    notes: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [purchasesRes, itemsRes, suppliersRes] = await Promise.all([
        supabase.from('purchases').select('*, items(*), suppliers(*)').order('purchase_date', { ascending: false }),
        supabase.from('items').select('*').order('name'),
        supabase.from('suppliers').select('*').order('name'),
      ]);
      setPurchases(purchasesRes.data || []);
      setItems(itemsRes.data || []);
      setSuppliers(suppliersRes.data || []);
    } catch (error) {
      console.error('Error loading purchases:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const selectedItem = items.find((i) => i.id === formData.item_id);
    const data = {
      item_id: formData.item_id,
      supplier_id: formData.supplier_id || null,
      quantity: parseFloat(formData.quantity) || 0,
      unit_price: parseFloat(formData.unit_price) || selectedItem?.unit_price || 0,
      purchase_date: formData.purchase_date,
      invoice_number: formData.invoice_number || null,
      notes: formData.notes || null,
    };

    try {
      if (editingPurchase) {
        const diff = parseFloat(formData.quantity) - (editingPurchase.quantity || 0);
        await supabase.from('purchases').update({
          ...data,
          is_edited: true,
          original_quantity: editingPurchase.original_quantity || editingPurchase.quantity,
          edited_at: new Date().toISOString(),
        }).eq('id', editingPurchase.id);
        if (diff !== 0) {
          await supabase.from('items').update({ quantity: selectedItem!.quantity + diff }).eq('id', formData.item_id);
        }
      } else {
        await supabase.from('purchases').insert(data);
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving purchase:', error);
    }
  }

  function openEditModal(purchase: Purchase) {
    setEditingPurchase(purchase);
    setFormData({
      item_id: purchase.item_id,
      supplier_id: purchase.supplier_id || '',
      quantity: purchase.quantity.toString(),
      unit_price: purchase.unit_price.toString(),
      purchase_date: purchase.purchase_date,
      invoice_number: purchase.invoice_number || '',
      notes: purchase.notes || '',
    });
    setShowModal(true);
  }

  function resetForm() {
    setFormData({
      item_id: '',
      supplier_id: '',
      quantity: '',
      unit_price: '',
      purchase_date: new Date().toISOString().split('T')[0],
      invoice_number: '',
      notes: '',
    });
    setEditingPurchase(null);
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Purchases</h1>
          <p className="text-slate-500">Record incoming inventory - supports backdating</p>
        </div>
        <button onClick={() => { resetForm(); setShowModal(true); }} className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors">
          <Plus className="w-5 h-5" /> New Purchase
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Date</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Item</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Supplier</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Quantity</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Price</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Total (AOA)</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">Status</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {purchases.map((purchase) => (
                  <tr key={purchase.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-600">{purchase.purchase_date}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{purchase.items?.name}</td>
                    <td className="px-4 py-3 text-slate-600">{purchase.suppliers?.name || '-'}</td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-medium text-emerald-600">+{purchase.quantity} {purchase.items?.unit}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">{purchase.unit_price.toLocaleString()}</td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">{purchase.total_price.toLocaleString()}</td>
                    <td className="px-4 py-3 text-center">
                      {purchase.is_edited && <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded">Edited</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEditModal(purchase)} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                          <Pencil className="w-4 h-4 text-slate-500" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <Modal title={editingPurchase ? 'Edit Purchase' : 'New Purchase'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Select label="Item *" required value={formData.item_id} onChange={(v) => { const item = items.find((i) => i.id === v); setFormData({ ...formData, item_id: v, unit_price: item?.unit_price.toString() || '' }); }} options={[{ value: '', label: 'Select item' }, ...items.map((i) => ({ value: i.id, label: `${i.name} (${i.quantity} ${i.unit})` }))]} />
            <Select label="Supplier" value={formData.supplier_id} onChange={(v) => setFormData({ ...formData, supplier_id: v })} options={[{ value: '', label: 'Select supplier' }, ...suppliers.map((s) => ({ value: s.id, label: s.name }))]} />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Quantity *" type="number" required value={formData.quantity} onChange={(v) => setFormData({ ...formData, quantity: v })} />
              <Input label="Unit Price (AOA) *" type="number" required value={formData.unit_price} onChange={(v) => setFormData({ ...formData, unit_price: v })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Purchase Date *" type="date" value={formData.purchase_date} onChange={(v) => setFormData({ ...formData, purchase_date: v })} />
              <Input label="Invoice Number" value={formData.invoice_number} onChange={(v) => setFormData({ ...formData, invoice_number: v })} />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg font-medium transition-colors">{editingPurchase ? 'Update' : 'Record'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState({ name: '', category: 'sauce', unit: 'pcs', unit_price: '', quantity: '', min_quantity: '10', source_item_id: '' });

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [productsRes, itemsRes] = await Promise.all([supabase.from('products').select('*').order('name'), supabase.from('items').select('*').order('name')]);
      setProducts(productsRes.data || []);
      setItems(itemsRes.data || []);
    } catch (error) {
      console.error('Error loading products:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const data = { name: formData.name, category: formData.category, unit: formData.unit, unit_price: parseFloat(formData.unit_price) || 0, quantity: parseFloat(formData.quantity) || 0, min_quantity: parseFloat(formData.min_quantity) || 10, source_item_id: formData.source_item_id || null };
    try {
      if (editingProduct) {
        await supabase.from('products').update(data).eq('id', editingProduct.id);
      } else {
        await supabase.from('products').insert(data);
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving product:', error);
    }
  }

  async function handleDelete(id: string) {
    if (confirm('Delete this product?')) {
      try { await supabase.from('products').delete().eq('id', id); loadData(); } catch (error) { console.error('Error deleting:', error); }
    }
  }

  function openEditModal(product: Product) {
    setEditingProduct(product);
    setFormData({ name: product.name, category: product.category, unit: product.unit, unit_price: product.unit_price.toString(), quantity: product.quantity.toString(), min_quantity: product.min_quantity.toString(), source_item_id: product.source_item_id || '' });
    setShowModal(true);
  }

  function resetForm() { setFormData({ name: '', category: 'sauce', unit: 'pcs', unit_price: '', quantity: '', min_quantity: '10', source_item_id: '' }); setEditingProduct(null); }

  const categoryLabels: Record<string, string> = { sauce: 'Sauces', chicken_cut: 'Chicken Cuts', drink: 'Drinks', other: 'Other' };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Products</h1>
          <p className="text-slate-500">Manufactured items: sauces, chicken cuts, etc.</p>
        </div>
        <button onClick={() => { resetForm(); setShowModal(true); }} className="bg-violet-500 hover:bg-violet-600 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors">
          <Plus className="w-5 h-5" /> Add Product
        </button>
      </div>

      {loading ? <div className="p-8 text-center text-slate-400">Loading...</div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(categoryLabels).map(([cat, label]) => {
            const catProducts = products.filter((p) => p.category === cat);
            if (catProducts.length === 0) return null;
            return (
              <div key={cat} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="bg-slate-50 px-4 py-3 border-b border-slate-200">
                  <h3 className="font-semibold text-slate-900">{label}</h3>
                </div>
                <div className="divide-y divide-slate-200">
                  {catProducts.map((prod) => (
                    <div key={prod.id} className="p-4 flex items-center justify-between hover:bg-slate-50">
                      <div>
                        <p className="font-medium text-slate-900">{prod.name}</p>
                        <p className={`text-sm ${prod.quantity <= prod.min_quantity ? 'text-red-600' : 'text-slate-500'}`}>{prod.quantity} {prod.unit} {prod.quantity <= prod.min_quantity && '(Low)'}</p>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => openEditModal(prod)} className="p-1.5 hover:bg-slate-100 rounded-lg"><Pencil className="w-4 h-4 text-slate-500" /></button>
                        <button onClick={() => handleDelete(prod.id)} className="p-1.5 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4 text-red-500" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <Modal title={editingProduct ? 'Edit Product' : 'Add Product'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Name *" required value={formData.name} onChange={(v) => setFormData({ ...formData, name: v })} />
            <Select label="Category *" value={formData.category} onChange={(v) => setFormData({ ...formData, category: v })} options={[{ value: 'sauce', label: 'Sauces' }, { value: 'chicken_cut', label: 'Chicken Cuts' }, { value: 'drink', label: 'Drinks' }, { value: 'other', label: 'Other' }]} />
            <div className="grid grid-cols-2 gap-4">
              <Select label="Unit *" value={formData.unit} onChange={(v) => setFormData({ ...formData, unit: v })} options={[{ value: 'pcs', label: 'pcs' }, { value: 'kg', label: 'kg' }, { value: 'L', label: 'L' }, { value: 'box', label: 'box' }]} />
              <Input label="Unit Price (AOA)" type="number" value={formData.unit_price} onChange={(v) => setFormData({ ...formData, unit_price: v })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Quantity" type="number" value={formData.quantity} onChange={(v) => setFormData({ ...formData, quantity: v })} />
              <Input label="Min Qty Alert" type="number" value={formData.min_quantity} onChange={(v) => setFormData({ ...formData, min_quantity: v })} />
            </div>
            <Select label="Source Item (optional)" value={formData.source_item_id} onChange={(v) => setFormData({ ...formData, source_item_id: v })} options={[{ value: '', label: 'None' }, ...items.map((i) => ({ value: i.id, label: i.name }))]} />
            <div className="flex justify-end gap-3 pt-4">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-violet-500 hover:bg-violet-600 text-white rounded-lg font-medium">{editingProduct ? 'Update' : 'Create'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function ProductionPage() {
  const [batches, setBatches] = useState<(ProductionBatch & { products?: Product })[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ product_id: '', quantity: '', production_date: new Date().toISOString().split('T')[0], notes: '' });
  const [ingredients, setIngredients] = useState<{ item_id: string; product_id: string; quantity: string }[]>([{ item_id: '', product_id: '', quantity: '' }]);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [batchesRes, productsRes, itemsRes] = await Promise.all([
        supabase.from('production_batches').select('*, products(*)').order('production_date', { ascending: false }),
        supabase.from('products').select('*').order('name'),
        supabase.from('items').select('*').order('name'),
      ]);
      setBatches(batchesRes.data || []);
      setProducts(productsRes.data || []);
      setItems(itemsRes.data || []);
    } catch (error) {
      console.error('Error loading production:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const { data: batch } = await supabase.from('production_batches').insert({
        product_id: formData.product_id,
        quantity_produced: parseFloat(formData.quantity) || 0,
        production_date: formData.production_date,
        notes: formData.notes || null,
      }).select().single();

      if (batch) {
        const ingredientsData = ingredients.filter((ing) => (ing.item_id || ing.product_id) && ing.quantity).map((ing) => ({
          batch_id: batch.id,
          item_id: ing.item_id || null,
          product_id: ing.product_id || null,
          quantity_used: parseFloat(ing.quantity) || 0,
        }));
        if (ingredientsData.length > 0) {
          await supabase.from('production_ingredients').insert(ingredientsData);
        }
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving production:', error);
    }
  }

  function resetForm() {
    setFormData({ product_id: '', quantity: '', production_date: new Date().toISOString().split('T')[0], notes: '' });
    setIngredients([{ item_id: '', product_id: '', quantity: '' }]);
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Production</h1>
          <p className="text-slate-500">Record production batches and track ingredients used</p>
        </div>
        <button onClick={() => { resetForm(); setShowModal(true); }} className="bg-rose-500 hover:bg-rose-600 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors">
          <Plus className="w-5 h-5" /> New Production
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Date</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Product</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Produced</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {batches.map((batch) => (
                  <tr key={batch.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-600">{batch.production_date}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{batch.products?.name}</td>
                    <td className="px-4 py-3 text-right">
                      <span className="font-medium text-violet-600">{batch.quantity_produced} {batch.products?.unit}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-sm">{batch.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <Modal title="New Production Batch" onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Select label="Product *" required value={formData.product_id} onChange={(v) => setFormData({ ...formData, product_id: v })} options={[{ value: '', label: 'Select product' }, ...products.map((p) => ({ value: p.id, label: `${p.name} (${p.category})` }))]} />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Quantity *" type="number" required value={formData.quantity} onChange={(v) => setFormData({ ...formData, quantity: v })} />
              <Input label="Date" type="date" value={formData.production_date} onChange={(v) => setFormData({ ...formData, production_date: v })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Ingredients Used</label>
              {ingredients.map((ing, idx) => (
                <div key={idx} className="grid grid-cols-3 gap-2 mb-2">
                  <select value={ing.item_id} onChange={(e) => { const newIng = [...ingredients]; newIng[idx].item_id = e.target.value; newIng[idx].product_id = ''; setIngredients(newIng); }} className="px-3 py-2 border border-slate-200 rounded-lg text-sm">
                    <option value="">Item...</option>
                    {items.map((i) => (<option key={i.id} value={i.id}>{i.name}</option>))}
                  </select>
                  <select value={ing.product_id} onChange={(e) => { const newIng = [...ingredients]; newIng[idx].product_id = e.target.value; newIng[idx].item_id = ''; setIngredients(newIng); }} className="px-3 py-2 border border-slate-200 rounded-lg text-sm">
                    <option value="">Or Product...</option>
                    {products.map((p) => (<option key={p.id} value={p.id}>{p.name}</option>))}
                  </select>
                  <div className="flex gap-2">
                    <input type="number" placeholder="Qty" value={ing.quantity} onChange={(e) => { const newIng = [...ingredients]; newIng[idx].quantity = e.target.value; setIngredients(newIng); }} className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm" />
                    {idx > 0 && <button type="button" onClick={() => setIngredients(ingredients.filter((_, i) => i !== idx))} className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><X className="w-4 h-4" /></button>}
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => setIngredients([...ingredients, { item_id: '', product_id: '', quantity: '' }])} className="text-sm text-violet-600 hover:text-violet-700">+ Add Ingredient</button>
            </div>
            <Input label="Notes" value={formData.notes} onChange={(v) => setFormData({ ...formData, notes: v })} />
            <div className="flex justify-end gap-3 pt-4">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-lg font-medium">Record Production</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function IssuesPage() {
  const [issues, setIssues] = useState<(Issue & { items?: Item; restaurants?: Restaurant | null })[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ item_id: '', quantity: '', issue_date: new Date().toISOString().split('T')[0], restaurant_id: '', department: '', issued_to: '', notes: '' });

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [issuesRes, itemsRes, productsRes, restaurantsRes] = await Promise.all([
        supabase.from('issues').select('*, items(*), restaurants(*)').order('issue_date', { ascending: false }),
        supabase.from('items').select('*').order('name'),
        supabase.from('products').select('*').order('name'),
        supabase.from('restaurants').select('*').order('name'),
      ]);
      setIssues(issuesRes.data || []);
      setItems(itemsRes.data || []);
      setProducts(productsRes.data || []);
      setRestaurants(restaurantsRes.data || []);
    } catch (error) {
      console.error('Error loading issues:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const data = { item_id: formData.item_id, quantity: parseFloat(formData.quantity) || 0, issue_date: formData.issue_date, restaurant_id: formData.restaurant_id || null, department: formData.department || null, issued_to: formData.issued_to || null, notes: formData.notes || null };
    try {
      await supabase.from('issues').insert(data);
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving issue:', error);
    }
  }

  function resetForm() {
    setFormData({ item_id: '', quantity: '', issue_date: new Date().toISOString().split('T')[0], restaurant_id: '', department: '', issued_to: '', notes: '' });
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Issues</h1>
          <p className="text-slate-500">Record inventory dispatched to restaurants</p>
        </div>
        <button onClick={() => { resetForm(); setShowModal(true); }} className="bg-rose-500 hover:bg-rose-600 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors">
          <Plus className="w-5 h-5" /> New Issue
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-400">Loading...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Date</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Item/Product</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Qty</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Restaurant</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Issued To</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {issues.map((issue) => (
                  <tr key={issue.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-600">{issue.issue_date}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">{issue.items?.name}</td>
                    <td className="px-4 py-3 text-right"><span className="font-medium text-rose-600">-{issue.quantity}</span></td>
                    <td className="px-4 py-3 text-slate-600">{issue.restaurants?.name || issue.department || '-'}</td>
                    <td className="px-4 py-3 text-slate-600">{issue.issued_to || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <Modal title="New Issue" onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Select label="Item *" required value={formData.item_id} onChange={(v) => setFormData({ ...formData, item_id: v })} options={[{ value: '', label: 'Select item' }, ...items.map((i) => ({ value: i.id, label: `${i.name} (${i.quantity} ${i.unit})` }))]} />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Quantity *" type="number" required value={formData.quantity} onChange={(v) => setFormData({ ...formData, quantity: v })} />
              <Input label="Date" type="date" value={formData.issue_date} onChange={(v) => setFormData({ ...formData, issue_date: v })} />
            </div>
            <Select label="Restaurant" value={formData.restaurant_id} onChange={(v) => setFormData({ ...formData, restaurant_id: v })} options={[{ value: '', label: 'Select restaurant' }, ...restaurants.map((r) => ({ value: r.id, label: r.name }))]} />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Department" value={formData.department} onChange={(v) => setFormData({ ...formData, department: v })} placeholder="e.g., Kitchen" />
              <Input label="Issued To" value={formData.issued_to} onChange={(v) => setFormData({ ...formData, issued_to: v })} placeholder="e.g., Chef Ahmed" />
            </div>
            <Input label="Notes" value={formData.notes} onChange={(v) => setFormData({ ...formData, notes: v })} />
            <div className="flex justify-end gap-3 pt-4">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-rose-500 hover:bg-rose-600 text-white rounded-lg font-medium">Record Issue</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(null);
  const [formData, setFormData] = useState({ name: '', type: 'restaurant', contact_person: '', phone: '', notes: '' });

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const { data } = await supabase.from('restaurants').select('*').order('name');
      setRestaurants(data || []);
    } catch (error) {
      console.error('Error loading restaurants:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const data = { name: formData.name, type: formData.type, contact_person: formData.contact_person || null, phone: formData.phone || null, notes: formData.notes || null };
    try {
      if (editingRestaurant) {
        await supabase.from('restaurants').update(data).eq('id', editingRestaurant.id);
      } else {
        await supabase.from('restaurants').insert(data);
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving restaurant:', error);
    }
  }

  async function handleDelete(id: string) {
    if (confirm('Delete this restaurant?')) {
      try { await supabase.from('restaurants').delete().eq('id', id); loadData(); } catch (error) { console.error('Error deleting:', error); }
    }
  }

  function openEditModal(restaurant: Restaurant) {
    setEditingRestaurant(restaurant);
    setFormData({ name: restaurant.name, type: restaurant.type || 'restaurant', contact_person: restaurant.contact_person || '', phone: restaurant.phone || '', notes: restaurant.notes || '' });
    setShowModal(true);
  }

  function resetForm() { setFormData({ name: '', type: 'restaurant', contact_person: '', phone: '', notes: '' }); setEditingRestaurant(null); }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Restaurants</h1>
          <p className="text-slate-500">Manage restaurants and departments</p>
        </div>
        <button onClick={() => { resetForm(); setShowModal(true); }} className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors">
          <Plus className="w-5 h-5" /> Add Restaurant
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? <div className="col-span-full text-center py-8 text-slate-400">Loading...</div> : restaurants.length === 0 ? <div className="col-span-full text-center py-8 text-slate-400">No restaurants</div> : restaurants.map((r) => (
          <div key={r.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-semibold text-slate-900">{r.name}</h3>
                <p className="text-sm text-slate-500">{r.type}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => openEditModal(r)} className="p-1.5 hover:bg-slate-100 rounded-lg"><Pencil className="w-4 h-4 text-slate-500" /></button>
                <button onClick={() => handleDelete(r.id)} className="p-1.5 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4 text-red-500" /></button>
              </div>
            </div>
            {r.contact_person && <p className="text-sm text-slate-600">Contact: {r.contact_person}</p>}
            {r.phone && <p className="text-sm text-slate-600">Phone: {r.phone}</p>}
          </div>
        ))}
      </div>

      {showModal && (
        <Modal title={editingRestaurant ? 'Edit Restaurant' : 'Add Restaurant'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Name *" required value={formData.name} onChange={(v) => setFormData({ ...formData, name: v })} />
            <Select label="Type" value={formData.type} onChange={(v) => setFormData({ ...formData, type: v })} options={[{ value: 'restaurant', label: 'Restaurant' }, { value: 'department', label: 'Department' }, { value: 'branch', label: 'Branch' }]} />
            <Input label="Contact Person" value={formData.contact_person} onChange={(v) => setFormData({ ...formData, contact_person: v })} />
            <Input label="Phone" value={formData.phone} onChange={(v) => setFormData({ ...formData, phone: v })} />
            <Input label="Notes" value={formData.notes} onChange={(v) => setFormData({ ...formData, notes: v })} />
            <div className="flex justify-end gap-3 pt-4">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium">{editingRestaurant ? 'Update' : 'Create'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [formData, setFormData] = useState({ name: '', contact_person: '', phone: '', email: '', address: '', notes: '' });

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const { data } = await supabase.from('suppliers').select('*').order('name');
      setSuppliers(data || []);
    } catch (error) {
      console.error('Error loading suppliers:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const data = { name: formData.name, contact_person: formData.contact_person || null, phone: formData.phone || null, email: formData.email || null, address: formData.address || null, notes: formData.notes || null };
    try {
      if (editingSupplier) {
        await supabase.from('suppliers').update(data).eq('id', editingSupplier.id);
      } else {
        await supabase.from('suppliers').insert(data);
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving supplier:', error);
    }
  }

  async function handleDelete(id: string) {
    if (confirm('Delete this supplier?')) {
      try { await supabase.from('suppliers').delete().eq('id', id); loadData(); } catch (error) { console.error('Error deleting:', error); }
    }
  }

  function openEditModal(supplier: Supplier) {
    setEditingSupplier(supplier);
    setFormData({ name: supplier.name, contact_person: supplier.contact_person || '', phone: supplier.phone || '', email: supplier.email || '', address: supplier.address || '', notes: supplier.notes || '' });
    setShowModal(true);
  }

  function resetForm() { setFormData({ name: '', contact_person: '', phone: '', email: '', address: '', notes: '' }); setEditingSupplier(null); }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Suppliers</h1>
          <p className="text-slate-500">Manage your suppliers</p>
        </div>
        <button onClick={() => { resetForm(); setShowModal(true); }} className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors">
          <Plus className="w-5 h-5" /> Add Supplier
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? <div className="col-span-full text-center py-8 text-slate-400">Loading...</div> : suppliers.length === 0 ? <div className="col-span-full text-center py-8 text-slate-400">No suppliers</div> : suppliers.map((s) => (
          <div key={s.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-5">
            <div className="flex items-start justify-between mb-3">
              <h3 className="font-semibold text-slate-900">{s.name}</h3>
              <div className="flex gap-1">
                <button onClick={() => openEditModal(s)} className="p-1.5 hover:bg-slate-100 rounded-lg"><Pencil className="w-4 h-4 text-slate-500" /></button>
                <button onClick={() => handleDelete(s.id)} className="p-1.5 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4 text-red-500" /></button>
              </div>
            </div>
            {s.contact_person && <p className="text-sm text-slate-600">Contact: {s.contact_person}</p>}
            {s.phone && <p className="text-sm text-slate-600">Phone: {s.phone}</p>}
            {s.email && <p className="text-sm text-slate-600">Email: {s.email}</p>}
            {s.address && <p className="text-sm text-slate-600">Address: {s.address}</p>}
          </div>
        ))}
      </div>

      {showModal && (
        <Modal title={editingSupplier ? 'Edit Supplier' : 'Add Supplier'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Name *" required value={formData.name} onChange={(v) => setFormData({ ...formData, name: v })} />
            <Input label="Contact Person" value={formData.contact_person} onChange={(v) => setFormData({ ...formData, contact_person: v })} />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Phone" value={formData.phone} onChange={(v) => setFormData({ ...formData, phone: v })} />
              <Input label="Email" value={formData.email} onChange={(v) => setFormData({ ...formData, email: v })} />
            </div>
            <Input label="Address" value={formData.address} onChange={(v) => setFormData({ ...formData, address: v })} />
            <Input label="Notes" value={formData.notes} onChange={(v) => setFormData({ ...formData, notes: v })} />
            <div className="flex justify-end gap-3 pt-4">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-medium">{editingSupplier ? 'Update' : 'Create'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function InventoryPage() {
  const [items, setItems] = useState<(Item & { suppliers?: Supplier | null })[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'low' | 'normal'>('all');

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [itemsRes, productsRes] = await Promise.all([supabase.from('items').select('*, suppliers(*)').order('name'), supabase.from('products').select('*').order('name')]);
      setItems(itemsRes.data || []);
      setProducts(productsRes.data || []);
    } catch (error) {
      console.error('Error loading inventory:', error);
    } finally {
      setLoading(false);
    }
  }

  const allItems = [...items.map((i) => ({ ...i, type: 'item' as const })), ...products.map((p) => ({ ...p, type: 'product' as const }))];
  const filtered = allItems.filter((item) => {
    if (filter === 'low') return item.quantity <= item.min_quantity;
    if (filter === 'normal') return item.quantity > item.min_quantity;
    return true;
  });

  const totalValue = items.reduce((sum, item) => sum + item.quantity * item.unit_price, 0) + products.reduce((sum, prod) => sum + prod.quantity * prod.unit_price, 0);
  const lowStockCount = allItems.filter((i) => i.quantity <= i.min_quantity).length;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Inventory</h1>
        <p className="text-slate-500">Current stock levels with alerts</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <p className="text-sm text-slate-500">Total Items & Products</p>
          <p className="text-2xl font-bold text-slate-900">{allItems.length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <p className="text-sm text-slate-500">Total Stock Value</p>
          <p className="text-2xl font-bold text-slate-900">{totalValue.toLocaleString()} AOA</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <p className="text-sm text-slate-500">Low Stock</p>
          <p className="text-2xl font-bold text-red-600">{lowStockCount}</p>
        </div>
      </div>

      <div className="flex gap-2 no-print">
        {[{ id: 'all' as const, label: 'All' }, { id: 'low' as const, label: 'Low Stock' }, { id: 'normal' as const, label: 'Normal' }].map((btn) => (
          <button key={btn.id} onClick={() => setFilter(btn.id)} className={`px-4 py-2 rounded-lg font-medium transition-colors ${filter === btn.id ? 'bg-amber-500 text-white' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}`}>{btn.label}</button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? <div className="p-8 text-center text-slate-400">Loading...</div> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Name</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Type</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Qty</th>
                  <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Value (AOA)</th>
                  <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((item: any) => {
                  const isLow = item.quantity <= item.min_quantity;
                  const value = item.quantity * item.unit_price;
                  return (
                    <tr key={`${item.type}-${item.id}`} className={`hover:bg-slate-50 ${isLow ? 'bg-red-50' : ''}`}>
                      <td className="px-4 py-3 font-medium text-slate-900">{item.name}</td>
                      <td className="px-4 py-3"><span className={`text-xs px-2 py-1 rounded ${item.type === 'product' ? 'bg-violet-100 text-violet-700' : 'bg-blue-100 text-blue-700'}`}>{item.type === 'product' ? 'Product' : 'Item'}</span></td>
                      <td className="px-4 py-3 text-right">{item.quantity} {item.unit}</td>
                      <td className="px-4 py-3 text-right">{value.toLocaleString()}</td>
                      <td className="px-4 py-3 text-center">{isLow ? <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 px-2 py-1 rounded text-sm font-medium"><AlertTriangle className="w-3 h-3" />Low</span> : <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded text-sm font-medium">OK</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function ConsumptionPage() {
  const [issues, setIssues] = useState<(Issue & { items?: Item; restaurants?: Restaurant | null })[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewType, setViewType] = useState<'daily' | 'monthly' | 'restaurant'>('daily');
  const [selectedRestaurant, setSelectedRestaurant] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [issuesRes, restaurantsRes] = await Promise.all([
        supabase.from('issues').select('*, items(*), restaurants(*)').order('issue_date', { ascending: false }),
        supabase.from('restaurants').select('*').order('name'),
      ]);
      setIssues(issuesRes.data || []);
      setRestaurants(restaurantsRes.data || []);
    } catch (error) {
      console.error('Error loading consumption:', error);
    } finally {
      setLoading(false);
    }
  }

  const today = new Date().toISOString().split('T')[0];
  const dailyIssues = issues.filter((i) => i.issue_date === today);
  const monthlyIssues = issues.filter((i) => i.issue_date?.startsWith(selectedMonth));
  const restaurantIssues = selectedRestaurant ? issues.filter((i) => i.restaurant_id === selectedRestaurant) : [];

  const dailyByItem = dailyIssues.reduce((acc: Record<string, { name: string; quantity: number; unit: string }>, i) => {
    const id = i.item_id;
    if (!acc[id]) acc[id] = { name: i.items?.name || '', quantity: 0, unit: i.items?.unit || '' };
    acc[id].quantity += i.quantity;
    return acc;
  }, {});

  const monthlyByItem = monthlyIssues.reduce((acc: Record<string, { name: string; quantity: number; unit: string; high: boolean }>, i) => {
    const id = i.item_id;
    if (!acc[id]) acc[id] = { name: i.items?.name || '', quantity: 0, unit: i.items?.unit || '', high: false };
    acc[id].quantity += i.quantity;
    return acc;
  }, {});

  Object.values(monthlyByItem).forEach((item) => { if (item.quantity > 100) item.high = true; });

  const byRestaurant = monthlyIssues.reduce((acc: Record<string, { name: string; quantity: number }[]>, i) => {
    const rId = i.restaurant_id || 'unknown';
    if (!acc[rId]) acc[rId] = [];
    const item = acc[rId].find((x) => x.name === i.items?.name);
    if (item) item.quantity += i.quantity;
    else if (i.items) acc[rId].push({ name: i.items.name, quantity: i.quantity });
    return acc;
  }, {});

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Consumption</h1>
        <p className="text-slate-500">Track daily, monthly, and per-restaurant consumption</p>
      </div>

      <div className="flex flex-wrap gap-2 no-print">
        {[{ id: 'daily' as const, label: 'Daily' }, { id: 'monthly' as const, label: 'Monthly' }, { id: 'restaurant' as const, label: 'By Restaurant' }].map((btn) => (
          <button key={btn.id} onClick={() => setViewType(btn.id)} className={`px-4 py-2 rounded-lg font-medium transition-colors ${viewType === btn.id ? 'bg-amber-500 text-white' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}`}>{btn.label}</button>
        ))}
      </div>

      {viewType === 'monthly' && (
        <input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg no-print" />
      )}

      {viewType === 'restaurant' && (
        <select value={selectedRestaurant} onChange={(e) => setSelectedRestaurant(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg no-print">
          <option value="">All Restaurants</option>
          {restaurants.map((r) => (<option key={r.id} value={r.id}>{r.name}</option>))}
        </select>
      )}

      {loading ? <div className="p-8 text-center text-slate-400">Loading...</div> : (
        <div className="space-y-4">
          {viewType === 'daily' && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h3 className="font-semibold text-slate-900 mb-4">Today's Consumption ({today})</h3>
              {Object.keys(dailyByItem).length === 0 ? <p className="text-slate-400 text-center">No issues today</p> : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {Object.values(dailyByItem).map((item, idx) => (
                    <div key={idx} className="bg-slate-50 rounded-lg p-3">
                      <p className="font-medium text-slate-900">{item.name}</p>
                      <p className="text-sm text-slate-600">{item.quantity} {item.unit}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {viewType === 'monthly' && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200">
                <h3 className="font-semibold text-slate-900">Monthly Consumption - {selectedMonth}</h3>
              </div>
              {Object.keys(monthlyByItem).length === 0 ? <div className="p-8 text-center text-slate-400">No consumption this month</div> : (
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-slate-600">Item</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-slate-600">Total Consumed</th>
                      <th className="px-4 py-3 text-center text-sm font-semibold text-slate-600">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {Object.values(monthlyByItem).map((item, idx) => (
                      <tr key={idx} className={`hover:bg-slate-50 ${item.high ? 'bg-amber-50' : ''}`}>
                        <td className="px-4 py-3 font-medium text-slate-900">{item.name}</td>
                        <td className="px-4 py-3 text-right">{item.quantity} {item.unit}</td>
                        <td className="px-4 py-3 text-center">
                          {item.high && <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-700 px-2 py-1 rounded text-sm"><AlertTriangle className="w-3 h-3" />High</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {viewType === 'restaurant' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {restaurants.filter((r) => selectedRestaurant ? r.id === selectedRestaurant : true).map((r) => {
                const rIssues = issues.filter((i) => i.restaurant_id === r.id);
                const rByItem = rIssues.reduce((acc: Record<string, number>, i) => { acc[i.items?.name || ''] = (acc[i.items?.name || ''] || 0) + i.quantity; return acc; }, {});
                return (
                  <div key={r.id} className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                    <h3 className="font-semibold text-slate-900 mb-3">{r.name}</h3>
                    {Object.keys(rByItem).length === 0 ? <p className="text-sm text-slate-400">No consumption</p> : (
                      <div className="space-y-2">
                        {Object.entries(rByItem).map(([name, qty]) => (
                          <div key={name} className="flex justify-between text-sm">
                            <span className="text-slate-600">{name}</span>
                            <span className="font-medium text-slate-900">{qty}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ReportsPage() {
  const [reportType, setReportType] = useState<'inventory' | 'purchases' | 'issues' | 'production' | 'monthly'>('inventory');
  const [items, setItems] = useState<(Item & { suppliers?: Supplier | null })[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [purchases, setPurchases] = useState<(Purchase & { items?: Item; suppliers?: Supplier | null })[]>([]);
  const [issues, setIssues] = useState<(Issue & { items?: Item; restaurants?: Restaurant | null })[]>([]);
  const [batches, setBatches] = useState<(ProductionBatch & { products?: Product })[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [itemsRes, productsRes, purchasesRes, issuesRes, batchesRes] = await Promise.all([
        supabase.from('items').select('*, suppliers(*)').order('name'),
        supabase.from('products').select('*').order('name'),
        supabase.from('purchases').select('*, items(*), suppliers(*)').order('purchase_date', { ascending: false }),
        supabase.from('issues').select('*, items(*), restaurants(*)').order('issue_date', { ascending: false }),
        supabase.from('production_batches').select('*, products(*)').order('production_date', { ascending: false }),
      ]);
      setItems(itemsRes.data || []);
      setProducts(productsRes.data || []);
      setPurchases(purchasesRes.data || []);
      setIssues(issuesRes.data || []);
      setBatches(batchesRes.data || []);
    } catch (error) {
      console.error('Error loading reports:', error);
    } finally {
      setLoading(false);
    }
  }

  const filterByDate = (date: string) => {
    if (!dateFrom && !dateTo) return true;
    if (dateFrom && date < dateFrom) return false;
    if (dateTo && date > dateTo) return false;
    return true;
  };

  const filteredPurchases = purchases.filter((p) => filterByDate(p.purchase_date));
  const filteredIssues = issues.filter((i) => filterByDate(i.issue_date));
  const monthlyIssues = issues.filter((i) => i.issue_date?.startsWith(selectedMonth));
  const monthlyPurchases = purchases.filter((p) => p.purchase_date?.startsWith(selectedMonth));

  const monthlyConsumption = monthlyIssues.reduce((acc: Record<string, { name: string; quantity: number; unit: string; high: boolean }>, i) => {
    const id = i.item_id;
    if (!acc[id]) acc[id] = { name: i.items?.name || '', quantity: 0, unit: i.items?.unit || '', high: false };
    acc[id].quantity += i.quantity;
    return acc;
  }, {});

  Object.values(monthlyConsumption).forEach((item) => { if (item.quantity > 50) item.high = true; });

  const totalPurchasesValue = filteredPurchases.reduce((sum, p) => sum + p.total_price, 0);
  const totalIssuesValue = filteredIssues.reduce((sum, i) => {
    const item = items.find((it) => it.id === i.item_id);
    return sum + (item ? i.quantity * item.unit_price : 0);
  }, 0);

  function handlePrint() { window.print(); }

  if (loading) {
    return <div className="p-6"><div className="animate-pulse space-y-6"><div className="h-8 bg-slate-200 rounded w-1/4"></div><div className="h-64 bg-slate-200 rounded"></div></div></div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
          <p className="text-slate-500">Print-ready inventory reports</p>
        </div>
        <button onClick={handlePrint} className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 transition-colors">
          <Printer className="w-5 h-5" /> Print Report
        </button>
      </div>

      <div className="flex flex-wrap gap-2 no-print">
        {[{ id: 'inventory' as const, label: 'Inventory' }, { id: 'purchases' as const, label: 'Purchases' }, { id: 'issues' as const, label: 'Issues' }, { id: 'production' as const, label: 'Production' }, { id: 'monthly' as const, label: 'Monthly Summary' }].map((btn) => (
          <button key={btn.id} onClick={() => setReportType(btn.id)} className={`px-4 py-2 rounded-lg font-medium transition-colors ${reportType === btn.id ? 'bg-amber-500 text-white' : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'}`}>{btn.label}</button>
        ))}
      </div>

      {(reportType === 'purchases' || reportType === 'issues') && (
        <div className="flex flex-wrap gap-4 items-end no-print">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">From</label>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">To</label>
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg" />
          </div>
          {(dateFrom || dateTo) && <button onClick={() => { setDateFrom(''); setDateTo(''); }} className="px-3 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Clear</button>}
        </div>
      )}

      {reportType === 'monthly' && (
        <input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg no-print" />
      )}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 print:shadow-none print:border-none">
        <div className="text-center mb-6 pb-4 border-b border-slate-200">
          <h2 className="text-xl font-bold text-slate-900">KOKOU CENTRAL KITCHEN</h2>
          <p className="text-slate-600">{reportType === 'inventory' && 'Inventory Status Report'}{reportType === 'purchases' && 'Purchases Report'}{reportType === 'issues' && 'Issues Report'}{reportType === 'production' && 'Production Report'}{reportType === 'monthly' && `Monthly Summary - ${selectedMonth}`}</p>
          <p className="text-sm text-slate-500">Generated: {new Date().toLocaleDateString()}</p>
        </div>

        {reportType === 'inventory' && (
          <>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="text-center p-3 bg-slate-50 rounded-lg"><p className="text-sm text-slate-500">Total Items</p><p className="text-xl font-bold text-slate-900">{items.length + products.length}</p></div>
              <div className="text-center p-3 bg-slate-50 rounded-lg"><p className="text-sm text-slate-500">Total Value</p><p className="text-xl font-bold text-slate-900">{(items.reduce((s, i) => s + i.quantity * i.unit_price, 0) + products.reduce((s, p) => s + p.quantity * p.unit_price, 0)).toLocaleString()} AOA</p></div>
              <div className="text-center p-3 bg-red-50 rounded-lg"><p className="text-sm text-slate-500">Low Stock</p><p className="text-xl font-bold text-red-600">{[...items, ...products].filter((i: any) => i.quantity <= i.min_quantity).length}</p></div>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-slate-100"><tr><th className="px-3 py-2 text-left font-semibold">Name</th><th className="px-3 py-2 text-left font-semibold">Type</th><th className="px-3 py-2 text-right font-semibold">Qty</th><th className="px-3 py-2 text-right font-semibold">Price</th><th className="px-3 py-2 text-right font-semibold">Value</th><th className="px-3 py-2 text-center font-semibold">Status</th></tr></thead>
              <tbody className="divide-y divide-slate-200">
                {[...items.map((i) => ({ ...i, type: 'Item' })), ...products.map((p) => ({ ...p, type: 'Product' }))].map((item: any) => (
                  <tr key={item.id}><td className="px-3 py-2">{item.name}</td><td className="px-3 py-2">{item.type}</td><td className="px-3 py-2 text-right">{item.quantity} {item.unit}</td><td className="px-3 py-2 text-right">{item.unit_price?.toLocaleString()}</td><td className="px-3 py-2 text-right">{(item.quantity * item.unit_price).toLocaleString()}</td><td className="px-3 py-2 text-center">{item.quantity <= item.min_quantity ? 'LOW' : 'OK'}</td></tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {reportType === 'purchases' && (
          <>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="text-center p-3 bg-slate-50 rounded-lg"><p className="text-sm text-slate-500">Total Purchases</p><p className="text-xl font-bold text-slate-900">{filteredPurchases.length}</p></div>
              <div className="text-center p-3 bg-slate-50 rounded-lg"><p className="text-sm text-slate-500">Total Value</p><p className="text-xl font-bold text-emerald-600">{totalPurchasesValue.toLocaleString()} AOA</p></div>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-slate-100"><tr><th className="px-3 py-2 text-left font-semibold">Date</th><th className="px-3 py-2 text-left font-semibold">Item</th><th className="px-3 py-2 text-left font-semibold">Supplier</th><th className="px-3 py-2 text-right font-semibold">Qty</th><th className="px-3 py-2 text-right font-semibold">Total</th></tr></thead>
              <tbody className="divide-y divide-slate-200">{filteredPurchases.map((p) => (<tr key={p.id}><td className="px-3 py-2">{p.purchase_date}</td><td className="px-3 py-2">{p.items?.name}</td><td className="px-3 py-2">{p.suppliers?.name || '-'}</td><td className="px-3 py-2 text-right">{p.quantity}</td><td className="px-3 py-2 text-right">{p.total_price.toLocaleString()}</td></tr>))}</tbody>
            </table>
          </>
        )}

        {reportType === 'issues' && (
          <>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="text-center p-3 bg-slate-50 rounded-lg"><p className="text-sm text-slate-500">Total Issues</p><p className="text-xl font-bold text-slate-900">{filteredIssues.length}</p></div>
              <div className="text-center p-3 bg-slate-50 rounded-lg"><p className="text-sm text-slate-500">Total Value</p><p className="text-xl font-bold text-rose-600">{totalIssuesValue.toLocaleString()} AOA</p></div>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-slate-100"><tr><th className="px-3 py-2 text-left font-semibold">Date</th><th className="px-3 py-2 text-left font-semibold">Item</th><th className="px-3 py-2 text-right font-semibold">Qty</th><th className="px-3 py-2 text-left font-semibold">Restaurant</th></tr></thead>
              <tbody className="divide-y divide-slate-200">{filteredIssues.map((i) => (<tr key={i.id}><td className="px-3 py-2">{i.issue_date}</td><td className="px-3 py-2">{i.items?.name}</td><td className="px-3 py-2 text-right">{i.quantity}</td><td className="px-3 py-2">{i.restaurants?.name || '-'}</td></tr>))}</tbody>
            </table>
          </>
        )}

        {reportType === 'production' && (
          <table className="w-full text-sm">
            <thead className="bg-slate-100"><tr><th className="px-3 py-2 text-left font-semibold">Date</th><th className="px-3 py-2 text-left font-semibold">Product</th><th className="px-3 py-2 text-right font-semibold">Produced</th></tr></thead>
            <tbody className="divide-y divide-slate-200">{batches.map((b) => (<tr key={b.id}><td className="px-3 py-2">{b.production_date}</td><td className="px-3 py-2">{b.products?.name}</td><td className="px-3 py-2 text-right">{b.quantity_produced}</td></tr>))}</tbody>
          </table>
        )}

        {reportType === 'monthly' && (
          <>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="text-center p-3 bg-emerald-50 rounded-lg"><p className="text-sm text-slate-500">Purchases Value</p><p className="text-xl font-bold text-emerald-600">{monthlyPurchases.reduce((s, p) => s + p.total_price, 0).toLocaleString()} AOA</p></div>
              <div className="text-center p-3 bg-rose-50 rounded-lg"><p className="text-sm text-slate-500">Issues Value</p><p className="text-xl font-bold text-rose-600">{monthlyIssues.reduce((s, i) => { const item = items.find((it) => it.id === i.item_id); return s + (item ? i.quantity * item.unit_price : 0); }, 0).toLocaleString()} AOA</p></div>
            </div>
            <h3 className="font-semibold text-slate-900 mb-3">High Consumption Items</h3>
            <table className="w-full text-sm">
              <thead className="bg-slate-100"><tr><th className="px-3 py-2 text-left font-semibold">Item</th><th className="px-3 py-2 text-right font-semibold">Consumed</th><th className="px-3 py-2 text-center font-semibold">Status</th></tr></thead>
              <tbody className="divide-y divide-slate-200">{Object.values(monthlyConsumption).sort((a: any, b: any) => b.quantity - a.quantity).map((item: any, idx) => (<tr key={idx} className={item.high ? 'bg-amber-50' : ''}><td className="px-3 py-2">{item.name}</td><td className="px-3 py-2 text-right">{item.quantity} {item.unit}</td><td className="px-3 py-2 text-center">{item.high && <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded text-xs font-medium">HIGH CONSUMPTION</span>}</td></tr>))}</tbody>
            </table>
          </>
        )}
      </div>
    </div>
  );
}

// Reusable Components
function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5 text-slate-500" /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

function Input({ label, type = 'text', required, value, onChange, placeholder }: { label: string; type?: string; required?: boolean; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}{required && ' *'}</label>
      <input type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500" />
    </div>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500">{options.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}</select>
    </div>
  );
}

export default App;
