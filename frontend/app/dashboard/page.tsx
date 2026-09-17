"use client";
import { useEffect, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";

type UserRole =
  | "ADMIN"
  | "MANAGER"
  | "AGENT"
  | "ACCOUNTANT";

type StoredUser = {
  id?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  role?: UserRole;
};

type CurrencyCode = "USD" | "EUR" | "TRY";

type UserBalances = Record<CurrencyCode, string | number>;


type ReceiveTransfer = {
  id: string;
  reference: string;
  amount: string | number;
  fee: string | number;
  totalAmount: string | number;
  currency: string;
  notes?: string | null;
  status:
    | "PENDING"
    | "IN_TRANSIT"
    | "ARRIVED_AT_OFFICE"
    | "COMPLETED"
    | "CANCELLED";
  receiverIdentityVerified: boolean;
  receiverIdentityVerifiedAt?: string | null;
  receiverIdDocumentUrl?: string | null;
  sender?: {
    id: string;
    fullName: string;
    phone: string;
    nationalId?: string | null;
  } | null;
  receiver?: {
    id: string;
    fullName: string;
    phone: string;
    nationalId?: string | null;
  } | null;
  deliveryOffice?: {
    id: string;
    name: string;
    address?: string | null;
    phone?: string | null;
    city?: {
      name: string;
      country?: {
        name: string;
        code: string;
      } | null;
    } | null;
  } | null;
};


type AppIconName =
  | "wallet"
  | "transfer"
  | "send"
  | "receive"
  | "money"
  | "chart"
  | "users"
  | "clipboard"
  | "building"
  | "globe"
  | "currency"
  | "inbox"
  | "package"
  | "camera"
  | "mapPin"
  | "phone"
  | "user"
  | "search"
  | "check"
  | "sun"
  | "moon"
  | "edit"
  | "logOut"
  | "close";

function AppIcon({
  name,
  size = 22,
  strokeWidth = 1.8,
}: {
  name: AppIconName;
  size?: number;
  strokeWidth?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    case "wallet":
      return (
        <svg {...common}>
          <path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H20" />
          <path d="M3 6.5v11A2.5 2.5 0 0 0 5.5 20H20a1 1 0 0 0 1-1v-9H6a3 3 0 0 1-3-3.5Z" />
          <path d="M16 14h.01" />
        </svg>
      );
    case "transfer":
      return (
        <svg {...common}>
          <path d="M4 7h13l-3-3" />
          <path d="M20 17H7l3 3" />
          <path d="M17 7l-3 3" />
          <path d="M7 17l3-3" />
        </svg>
      );
    case "send":
      return (
        <svg {...common}>
          <path d="M22 2 11 13" />
          <path d="m22 2-7 20-4-9-9-4Z" />
        </svg>
      );
    case "receive":
      return (
        <svg {...common}>
          <path d="M12 3v14" />
          <path d="m7 12 5 5 5-5" />
          <path d="M5 21h14" />
        </svg>
      );
    case "money":
      return (
        <svg {...common}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <circle cx="12" cy="12" r="3" />
          <path d="M7 8h.01M17 16h.01" />
        </svg>
      );
    case "chart":
      return (
        <svg {...common}>
          <path d="M4 19V5" />
          <path d="M4 19h16" />
          <path d="m7 15 3-4 3 2 4-6" />
        </svg>
      );
    case "users":
      return (
        <svg {...common}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "clipboard":
      return (
        <svg {...common}>
          <rect x="5" y="4" width="14" height="17" rx="2" />
          <path d="M9 4V2h6v2" />
          <path d="M8 9h8M8 13h8M8 17h5" />
        </svg>
      );
    case "building":
      return (
        <svg {...common}>
          <path d="M4 21V5a2 2 0 0 1 2-2h12v18" />
          <path d="M4 21h16" />
          <path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2" />
          <path d="M10 21v-3h4v3" />
        </svg>
      );
    case "globe":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18" />
          <path d="M12 3a14 14 0 0 1 0 18" />
          <path d="M12 3a14 14 0 0 0 0 18" />
        </svg>
      );
    case "currency":
      return (
        <svg {...common}>
          <circle cx="8" cy="12" r="5" />
          <circle cx="16" cy="12" r="5" />
          <path d="M8 9v6M6 12h4M16 9v6M14 12h4" />
        </svg>
      );
    case "inbox":
      return (
        <svg {...common}>
          <path d="M4 4h16l1 9h-6l-2 3-2-3H3Z" />
          <path d="M4 20h16" />
        </svg>
      );
    case "package":
      return (
        <svg {...common}>
          <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z" />
          <path d="m4 7.5 8 4.5 8-4.5" />
          <path d="M12 12v9" />
        </svg>
      );
    case "camera":
      return (
        <svg {...common}>
          <path d="M4 7h3l1.5-2h7L17 7h3v12H4Z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
      );
    case "mapPin":
      return (
        <svg {...common}>
          <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" />
          <circle cx="12" cy="10" r="2.2" />
        </svg>
      );
    case "phone":
      return (
        <svg {...common}>
          <path d="M7 3h3l1.5 4-2 1.5a13 13 0 0 0 6 6L17 12l4 1.5v3a3 3 0 0 1-3.2 3C10.2 18.7 5.3 13.8 4.5 6.2A3 3 0 0 1 7 3Z" />
        </svg>
      );
    case "user":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      );
    case "search":
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 5 5" />
        </svg>
      );
    case "check":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="m8 12 2.5 2.5L16 9" />
        </svg>
      );
    case "sun":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.65 17.65l1.42 1.42M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.65 6.35l1.42-1.42" />
        </svg>
      );
    case "moon":
      return (
        <svg {...common}>
          <path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8 8 0 1 0 20 15.5Z" />
        </svg>
      );
    case "edit":
      return (
        <svg {...common}>
          <path d="M12 20h9" />
          <path d="m16.5 3.5 4 4L10 18l-5 1 1-5Z" />
        </svg>
      );
    case "logOut":
      return (
        <svg {...common}>
          <path d="M10 17l5-5-5-5" />
          <path d="M15 12H3" />
          <path d="M21 3v18" />
        </svg>
      );
    case "close":
      return (
        <svg {...common}>
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      );
    default:
      return null;
  }
}

type SentTransfer = {
  id: string;
  reference: string;
  amount: string | number;
  fee: string | number;
  totalAmount: string | number;
  exchangeRate: string | number;
  currency: string;
  notes?: string | null;
  status:
    | "PENDING"
    | "IN_TRANSIT"
    | "ARRIVED_AT_OFFICE"
    | "COMPLETED"
    | "CANCELLED";
  sender: {
    id: string;
    fullName: string;
    phone: string;
  };
  receiver: {
    id: string;
    fullName: string;
    phone: string;
  };
  deliveryOffice: {
    id: string;
    name: string;
    address?: string | null;
    city: {
      name: string;
      country: {
        name: string;
        code: string;
      };
    };
  };
};


export default function DashboardPage() {
  const router = useRouter();

  const [menuOpen, setMenuOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const [user, setUser] = useState<StoredUser | null>(null);
  const [role, setRole] = useState<UserRole>("AGENT");

  const [balances, setBalances] = useState<UserBalances>({
    USD: 0,
    EUR: 0,
    TRY: 0,
  });

  const [balancesLoading, setBalancesLoading] = useState(true);
  const [totalTransfers, setTotalTransfers] = useState(0);
  const [totalCommission, setTotalCommission] = useState(0);
  const [allTransfers, setAllTransfers] = useState<SentTransfer[]>([]);
  const [showTransferDetails, setShowTransferDetails] = useState(false);



  // =========================
  // RECEIVE TRANSFER
  // =========================

  const [showReceivePanel, setShowReceivePanel] =
    useState(false);

  const [receiveReference, setReceiveReference] =
    useState("");

  const [receiveTransfer, setReceiveTransfer] =
    useState<ReceiveTransfer | null>(null);

  const [receiveLoading, setReceiveLoading] =
    useState(false);

  const [identityFile, setIdentityFile] =
    useState<File | null>(null);

  const [identityPreviewUrl, setIdentityPreviewUrl] =
    useState("");

  const [identityUploading, setIdentityUploading] =
    useState(false);

  const [receiveArriving, setReceiveArriving] =
    useState(false);

  const [receiveCompleting, setReceiveCompleting] =
    useState(false);

  const [receiveError, setReceiveError] =
    useState("");

  const [receiveSuccess, setReceiveSuccess] =
    useState("");

  // =========================
  // LOAD USER + ROLE
  // =========================

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("user");

      if (!storedUser) {
        router.push("/");
        return;
      }

      const parsedUser: StoredUser = JSON.parse(
        storedUser
      );

      setUser(parsedUser);

      if (
        parsedUser.role === "ADMIN" ||
        parsedUser.role === "MANAGER" ||
        parsedUser.role === "AGENT" ||
        parsedUser.role === "ACCOUNTANT"
      ) {
        setRole(parsedUser.role);
      } else {
        setRole("AGENT");
      }
    } catch (error) {
      console.error("User load error:", error);

      localStorage.removeItem("token");
      localStorage.removeItem("user");

      router.push("/");
    }
  }, [router]);

  // =========================
  // LOAD CURRENT USER BALANCES
  // =========================

  useEffect(() => {
    async function loadBalances() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          return;
        }

        setBalancesLoading(true);

        const response = await fetch(
          "http://localhost:5000/api/balances/me",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result?.message || "فشل جلب الأرصدة"
          );
        }

        const data = result?.data || {};

        setBalances({
          USD: Number(data.USD) || 0,
          EUR: Number(data.EUR) || 0,
          TRY: Number(data.TRY) || 0,
        });
      } catch (error) {
        console.error("Load Balances Error:", error);
      } finally {
        setBalancesLoading(false);
      }
    }

    loadBalances();

    const interval = setInterval(
      loadBalances,
      60 * 1000
    );

    return () => clearInterval(interval);
  }, []);

  // =========================
  // LOAD TOTAL TRANSFERS
  // =========================

  useEffect(() => {
    async function loadTotalTransfers() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          return;
        }

        const response = await fetch(
          "http://localhost:5000/api/transfers",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result?.message || "فشل جلب عدد الحوالات"
          );
        }

        const transfers = Array.isArray(result?.data)
          ? result.data
          : [];

        setAllTransfers(transfers);
        setTotalTransfers(transfers.length);

        // مجموع عمولات الحوالات التي تم تحويلها/إتمامها فقط
        const completedCommission = transfers
          .filter(
            (transfer: { status?: string }) =>
              transfer.status === "COMPLETED"
          )
          .reduce(
            (sum: number, transfer: { fee?: string | number }) =>
              sum + (Number(transfer.fee) || 0),
            0
          );

        setTotalCommission(completedCommission);
      } catch (error) {
        console.error(
          "Load Total Transfers Error:",
          error
        );
      }
    }

    loadTotalTransfers();
  }, []);

  // =========================
  // THEME
  // =========================

  useEffect(() => {
    function updateTheme() {
      const hour = new Date().getHours();
      const isNight = hour >= 18 || hour < 6;

      setDarkMode(isNight);

      if (isNight) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }

    updateTheme();

    const interval = setInterval(
      updateTheme,
      60 * 1000
    );

    return () => clearInterval(interval);
  }, []);

  // =========================
  // RECEIVE TRANSFER HELPERS
  // =========================

  useEffect(() => {
    return () => {
      if (identityPreviewUrl) {
        URL.revokeObjectURL(identityPreviewUrl);
      }
    };
  }, [identityPreviewUrl]);

  function getToken() {
    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error("يجب تسجيل الدخول أولاً");
    }

    return token;
  }

  function clearReceiveState() {
    setReceiveTransfer(null);
    setIdentityFile(null);
    setReceiveError("");
    setReceiveSuccess("");

    if (identityPreviewUrl) {
      URL.revokeObjectURL(identityPreviewUrl);
      setIdentityPreviewUrl("");
    }
  }

  async function searchReceiveTransfer() {
    const reference = receiveReference.trim();

    if (!reference) {
      setReceiveError("أدخل رقم الحوالة أولاً");
      setReceiveSuccess("");
      return;
    }

    try {
      setReceiveLoading(true);
      setReceiveError("");
      setReceiveSuccess("");
      setReceiveTransfer(null);
      setIdentityFile(null);

      if (identityPreviewUrl) {
        URL.revokeObjectURL(identityPreviewUrl);
        setIdentityPreviewUrl("");
      }

      const token = getToken();

      const response = await fetch(
        `http://localhost:5000/api/transfers/reference/${encodeURIComponent(reference)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "لم يتم العثور على الحوالة"
        );
      }

      setReceiveTransfer(result.data);
    } catch (error) {
      console.error(
        "Receive Transfer Search Error:",
        error
      );

      setReceiveError(
        error instanceof Error
          ? error.message
          : "فشل البحث عن الحوالة"
      );
    } finally {
      setReceiveLoading(false);
    }
  }

  async function arriveTransferAtOffice() {
    if (!receiveTransfer) {
      setReceiveError("ابحث عن الحوالة أولاً");
      setReceiveSuccess("");
      return;
    }

    if (receiveTransfer.status !== "IN_TRANSIT") {
      setReceiveError(
        receiveTransfer.status === "PENDING"
          ? "الحوالة ما زالت معلقة، يجب إرسالها من المكتب المرسل أولاً"
          : receiveTransfer.status === "ARRIVED_AT_OFFICE"
          ? "الحوالة مسجلة بالفعل كواصلـة إلى المكتب"
          : "لا يمكن تسجيل وصول الحوالة بالحالة الحالية"
      );
      setReceiveSuccess("");
      return;
    }

    try {
      setReceiveArriving(true);
      setReceiveError("");
      setReceiveSuccess("");

      const token = getToken();

      const response = await fetch(
        `http://localhost:5000/api/transfers/${receiveTransfer.id}/arrive`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "فشل تسجيل وصول الحوالة إلى المكتب"
        );
      }

      setReceiveTransfer((current) =>
        current
          ? {
              ...current,
              status: "ARRIVED_AT_OFFICE",
            }
          : current
      );

      setReceiveSuccess(
        "✅ تم تسجيل وصول الحوالة إلى مكتب التسليم بنجاح"
      );
    } catch (error) {
      console.error(
        "Arrive Transfer Error:",
        error
      );

      setReceiveError(
        error instanceof Error
          ? error.message
          : "فشل تسجيل وصول الحوالة إلى المكتب"
      );
    } finally {
      setReceiveArriving(false);
    }
  }

  function handleIdentityFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0] || null;

    setReceiveError("");
    setReceiveSuccess("");
    setIdentityFile(file);

    if (identityPreviewUrl) {
      URL.revokeObjectURL(identityPreviewUrl);
      setIdentityPreviewUrl("");
    }

    if (file) {
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
      ];

      if (!allowedTypes.includes(file.type)) {
        setIdentityFile(null);
        setReceiveError(
          "يسمح فقط بصور JPG أو PNG أو WEBP"
        );
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setIdentityFile(null);
        setReceiveError(
          "حجم صورة الهوية يجب ألا يتجاوز 5 ميغابايت"
        );
        return;
      }

      setIdentityPreviewUrl(
        URL.createObjectURL(file)
      );
    }
  }

  async function verifyReceiverIdentity() {
    if (!receiveTransfer) {
      setReceiveError("ابحث عن الحوالة أولاً");
      return;
    }

    if (
      receiveTransfer.status !==
      "ARRIVED_AT_OFFICE"
    ) {
      setReceiveError(
        "لا يمكن التحقق من الهوية قبل وصول الحوالة إلى المكتب"
      );
      return;
    }

    if (receiveTransfer.receiverIdentityVerified) {
      setReceiveError("تم التحقق من الهوية مسبقًا");
      return;
    }

    if (!identityFile) {
      setReceiveError(
        "اختر صورة هوية المستلم أولاً"
      );
      return;
    }

    try {
      setIdentityUploading(true);
      setReceiveError("");
      setReceiveSuccess("");

      const token = getToken();
      const formData = new FormData();
      formData.append("identity", identityFile);

      const response = await fetch(
        `http://localhost:5000/api/transfers/${receiveTransfer.id}/verify-identity`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "فشل التحقق من هوية المستلم"
        );
      }

      setReceiveTransfer(result.data);
      setReceiveSuccess(
        "✅ تم رفع صورة الهوية وتسجيل التحقق بنجاح"
      );
    } catch (error) {
      console.error(
        "Verify Receiver Identity Error:",
        error
      );

      setReceiveError(
        error instanceof Error
          ? error.message
          : "فشل التحقق من الهوية"
      );
    } finally {
      setIdentityUploading(false);
    }
  }

  async function completeReceiveTransfer() {
    if (!receiveTransfer) {
      setReceiveError("ابحث عن الحوالة أولاً");
      return;
    }

    if (
      receiveTransfer.status !==
      "ARRIVED_AT_OFFICE"
    ) {
      setReceiveError(
        "الحوالة ليست جاهزة للتسليم"
      );
      return;
    }

    if (!receiveTransfer.receiverIdentityVerified) {
      setReceiveError(
        "يجب التحقق من هوية المستلم أولاً"
      );
      return;
    }

    const confirmed = window.confirm(
      `هل أنت متأكد من تسليم الحوالة ${receiveTransfer.reference} للمستلم؟`
    );

    if (!confirmed) {
      return;
    }

    try {
      setReceiveCompleting(true);
      setReceiveError("");
      setReceiveSuccess("");

      const token = getToken();

      const response = await fetch(
        `http://localhost:5000/api/transfers/${receiveTransfer.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: "COMPLETED",
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "فشل تسليم الحوالة"
        );
      }

      setReceiveTransfer((current) =>
        current
          ? {
              ...current,
              status: "COMPLETED",
            }
          : current
      );

      setReceiveSuccess(
        "✅ تم تسليم الحوالة بنجاح، وأصبحت خارج عهدة المكتب"
      );
    } catch (error) {
      console.error(
        "Complete Receive Transfer Error:",
        error
      );

      setReceiveError(
        error instanceof Error
          ? error.message
          : "فشل تسليم الحوالة"
      );
    } finally {
      setReceiveCompleting(false);
    }
  }

  function getTransferStatusLabel(
    status: ReceiveTransfer["status"]
  ) {
    switch (status) {
      case "PENDING":
        return "معلقة";
      case "IN_TRANSIT":
        return "في الطريق إلى المكتب";
      case "ARRIVED_AT_OFFICE":
        return "وصلت إلى المكتب";
      case "COMPLETED":
        return "تم التسليم";
      case "CANCELLED":
        return "ملغاة";
      default:
        return status;
    }
  }

  // =========================
  // LOGOUT
  // =========================

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    router.push("/");
  }

  // =========================
  // ROLE NAME
  // =========================

  function getRoleName() {
    switch (role) {
      case "ADMIN":
        return "مسؤول النظام";

      case "MANAGER":
        return "مدير فرع";

      case "ACCOUNTANT":
        return "محاسب";

      default:
        return "موظف حوالات";
    }
  }

  // =========================
  // PERMISSIONS
  // =========================

  const isAdmin = role === "ADMIN";
  const isManager = role === "MANAGER";
  const isAccountant = role === "ACCOUNTANT";
  const isAgent = role === "AGENT";

  const canManageTransfers =
    isAdmin || isManager;

  const canManageBalances =
    isAdmin || isManager || isAccountant;

  const canViewReports =
    isAdmin || isManager || isAccountant;

  return (
    <main
      dir="rtl"
      className={`min-h-screen transition-colors duration-300 ${
        darkMode
          ? "bg-[#080d18] text-white"
          : "bg-[#f5f7fb] text-slate-900"
      }`}
    >
      {/* =========================
          HEADER
      ========================= */}

      <header
        className={`sticky top-0 z-50 border-b backdrop-blur ${
          darkMode
            ? "border-slate-800 bg-[#0b1220]/95"
            : "border-slate-200 bg-white/95"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">

          {/* LOGO */}
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl text-xl font-bold shadow-sm ${
                darkMode
                  ? "bg-white text-slate-900"
                  : "bg-slate-900 text-white"
              }`}
            >
              ح
            </div>

            <div>
              <h1
                className={`text-lg font-bold ${
                  darkMode
                    ? "text-white"
                    : "text-slate-900"
                }`}
              >
                نظام الحوالات
              </h1>

              <p
                className={`text-xs ${
                  darkMode
                    ? "text-slate-400"
                    : "text-slate-500"
                }`}
              >
                لوحة التحكم
              </p>
            </div>
          </div>

          {/* DESKTOP */}
          <div className="hidden items-center gap-3 sm:flex">

            <div
              className={`flex h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium ${
                darkMode
                  ? "border-slate-700 bg-slate-800 text-slate-200"
                  : "border-slate-200 bg-white text-slate-700"
              }`}
            >
              {darkMode
                ? <><AppIcon name="moon" size={16} /> الوضع الليلي</>
                : <><AppIcon name="sun" size={16} /> الوضع النهاري</>}
            </div>

            <div
              className={`rounded-xl border px-4 py-2 text-right ${
                darkMode
                  ? "border-slate-700 bg-slate-800"
                  : "border-slate-200 bg-slate-50"
              }`}
            >
              <p
                className={`text-sm font-semibold ${
                  darkMode
                    ? "text-white"
                    : "text-slate-800"
                }`}
              >
                {user?.fullName || "المستخدم"}
              </p>

              <p
                className={`text-xs ${
                  darkMode
                    ? "text-slate-400"
                    : "text-slate-500"
                }`}
              >
                {user?.email || "user@email.com"}
              </p>

              <p
                className={`mt-1 text-[11px] font-bold ${
                  darkMode
                    ? "text-blue-400"
                    : "text-blue-600"
                }`}
              >
                {getRoleName()}
              </p>
            </div>

            <button
              type="button"
              onClick={logout}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                darkMode
                  ? "bg-red-950/40 text-red-400 hover:bg-red-950/70"
                  : "bg-red-50 text-red-600 hover:bg-red-100"
              }`}
            >
              تسجيل الخروج
            </button>
          </div>

          {/* MOBILE */}
          <div className="flex items-center gap-2 sm:hidden">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl border text-xl ${
                darkMode
                  ? "border-slate-700 bg-slate-800"
                  : "border-slate-200 bg-white"
              }`}
            >
              {darkMode ? <AppIcon name="moon" size={20} /> : <AppIcon name="sun" size={20} />}
            </div>

            <button
              type="button"
              onClick={() =>
                setMenuOpen(!menuOpen)
              }
              className={`flex h-11 w-11 items-center justify-center rounded-xl border text-xl ${
                darkMode
                  ? "border-slate-700 bg-slate-800"
                  : "border-slate-200 bg-white"
              }`}
            >
              {menuOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {/* MOBILE MENU */}
        {menuOpen && (
          <div
            className={`border-t px-4 py-4 sm:hidden ${
              darkMode
                ? "border-slate-800 bg-[#0b1220]"
                : "border-slate-200 bg-white"
            }`}
          >
            <div
              className={`mb-4 rounded-xl p-4 ${
                darkMode
                  ? "bg-slate-800"
                  : "bg-slate-50"
              }`}
            >
              <p
                className={`text-sm font-semibold ${
                  darkMode
                    ? "text-white"
                    : "text-slate-800"
                }`}
              >
                {user?.fullName || "المستخدم"}
              </p>

              <p
                className={`mt-1 text-xs ${
                  darkMode
                    ? "text-slate-400"
                    : "text-slate-500"
                }`}
              >
                {user?.email || "user@email.com"}
              </p>

              <p
                className={`mt-2 text-xs font-bold ${
                  darkMode
                    ? "text-blue-400"
                    : "text-blue-600"
                }`}
              >
                {getRoleName()}
              </p>
            </div>

            <button
              type="button"
              onClick={logout}
              className={`w-full rounded-xl px-4 py-3 text-sm font-semibold ${
                darkMode
                  ? "bg-red-950/40 text-red-400"
                  : "bg-red-50 text-red-600"
              }`}
            >
              تسجيل الخروج
            </button>
          </div>
        )}
      </header>

      {/* =========================
          MAIN
      ========================= */}

      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">

        {/* WELCOME */}
        <section className="mb-7">
          <div
            className={`rounded-3xl p-6 shadow-lg sm:p-8 ${
              darkMode
                ? "bg-gradient-to-l from-[#172033] to-[#0f172a]"
                : "bg-gradient-to-l from-slate-900 to-slate-700"
            }`}
          >
            <p className="text-sm text-slate-300">
              مرحباً بك
            </p>

            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              أهلاً {user?.fullName || "بك"} في لوحة التحكم
            </h2>

            <div className="mt-3 inline-flex rounded-full bg-white/10 px-4 py-2 text-sm font-semibold text-white">
              {getRoleName()}
            </div>
          </div>
        </section>

        {/* CURRENCY BALANCES */}
        <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* USD */}
          <div
            className={`rounded-2xl border p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md ${
              darkMode
                ? "border-slate-800 bg-[#111827]"
                : "border-slate-200 bg-white"
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">
                  الدولار الأمريكي
                </p>
                <p
                  className={`mt-3 text-2xl font-bold ${
                    darkMode
                      ? "text-white"
                      : "text-slate-900"
                  }`}
                >
                  {balancesLoading
                    ? "..."
                    : `${Number(balances.USD).toFixed(2)} USD`}
                </p>
              </div>

              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50 text-slate-700">
                <AppIcon name="money" size={24} />
              </span>
            </div>

            <p className="mt-2 text-xs font-medium text-green-600">
              USD
            </p>
          </div>

          {/* EUR */}
          <div
            className={`rounded-2xl border p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md ${
              darkMode
                ? "border-slate-800 bg-[#111827]"
                : "border-slate-200 bg-white"
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">
                  اليورو
                </p>
                <p
                  className={`mt-3 text-2xl font-bold ${
                    darkMode
                      ? "text-white"
                      : "text-slate-900"
                  }`}
                >
                  {balancesLoading
                    ? "..."
                    : `${Number(balances.EUR).toFixed(2)} EUR`}
                </p>
              </div>

              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-slate-700">
                <AppIcon name="currency" size={24} />
              </span>
            </div>

            <p className="mt-2 text-xs font-medium text-blue-600">
              EUR
            </p>
          </div>

          {/* TRY */}
          <div
            className={`rounded-2xl border p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md ${
              darkMode
                ? "border-slate-800 bg-[#111827]"
                : "border-slate-200 bg-white"
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-400">
                  الليرة التركية
                </p>
                <p
                  className={`mt-3 text-2xl font-bold ${
                    darkMode
                      ? "text-white"
                      : "text-slate-900"
                  }`}
                >
                  {balancesLoading
                    ? "..."
                    : `${Number(balances.TRY).toFixed(2)} TRY`}
                </p>
              </div>

              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-50 text-slate-700">
                <AppIcon name="wallet" size={24} />
              </span>
            </div>

            <p className="mt-2 text-xs font-medium text-orange-600">
              TRY
            </p>
          </div>
        </section>

        {/* STATISTICS */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

          {/* TOTAL TRANSFERS */}
          <div
            className={`rounded-2xl border p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md ${
              darkMode
                ? "border-slate-800 bg-[#111827]"
                : "border-slate-200 bg-white"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p
                  className={
                    darkMode
                      ? "text-sm text-slate-400"
                      : "text-sm text-slate-500"
                  }
                >
                  إجمالي الحوالات
                </p>

                <p
                  className={`mt-4 text-2xl font-bold ${
                    darkMode
                      ? "text-white"
                      : "text-slate-900"
                  }`}
                >
                  {totalTransfers}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  حوالة
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-slate-700">
                  <AppIcon name="transfer" size={22} />
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setShowTransferDetails((current) => !current)
                  }
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    darkMode
                      ? "bg-slate-800 text-slate-200 hover:bg-slate-700"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {showTransferDetails ? "إخفاء" : "التفاصيل"}
                </button>
              </div>
            </div>

            {showTransferDetails && (
              <div
                className={`mt-4 rounded-xl border p-3 ${
                  darkMode
                    ? "border-slate-800 bg-slate-900/60"
                    : "border-slate-100 bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-400">
                    مجموع العمولة للحوالات المكتملة
                  </span>

                  <span
                    className={`text-sm font-bold ${
                      darkMode
                        ? "text-green-400"
                        : "text-green-700"
                    }`}
                  >
                    {totalCommission.toFixed(2)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* SENT */}
          <button
            type="button"
            onClick={() => router.push("/sent-transfers")}
            className={`rounded-2xl border p-5 text-right shadow-sm transition hover:-translate-y-1 hover:shadow-md ${
              darkMode
                ? "border-slate-800 bg-[#111827]"
                : "border-slate-200 bg-white"
            } cursor-pointer`}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">
                الحوالات المرسلة
              </p>

              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-slate-700">
                <AppIcon name="send" size={22} />
              </span>
            </div>

            <p
              className={`mt-4 text-2xl font-bold ${
                darkMode
                  ? "text-white"
                  : "text-slate-900"
              }`}
            >
              {allTransfers.filter(
                (transfer) => transfer.status !== "CANCELLED"
              ).length}
            </p>

            <p className="mt-2 text-xs text-slate-400">
              فتح سجل الحوالات المرسلة ←
            </p>
          </button>

          {/* RECEIVED */}
          <div
            className={`rounded-2xl border p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md ${
              darkMode
                ? "border-slate-800 bg-[#111827]"
                : "border-slate-200 bg-white"
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">
                الحوالات المستلمة
              </p>

              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-slate-700">
                <AppIcon name="receive" size={22} />
              </span>
            </div>

            <p
              className={`mt-4 text-2xl font-bold ${
                darkMode
                  ? "text-white"
                  : "text-slate-900"
              }`}
            >
              0
            </p>

            <p className="mt-2 text-xs text-slate-400">
              عملية
            </p>
          </div>
        </section>

        {/* =========================
            BASIC ACTIONS
        ========================= */}

        <section className="mt-6 grid gap-4 md:grid-cols-2">

          {/* SEND */}
          <button
            type="button"
            onClick={() =>
              router.push("/transfers-create")
            }
            className={`group rounded-2xl p-6 text-right shadow-md transition hover:-translate-y-1 hover:shadow-xl ${
              darkMode
                ? "bg-[#111827] text-white hover:bg-[#172033]"
                : "bg-slate-900 text-white hover:bg-slate-800"
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold">
                  إرسال حوالة
                </h3>

                <p className="mt-2 text-sm text-slate-300">
                  إنشاء وإرسال حوالة مالية
                </p>
              </div>

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-3xl">
                <AppIcon name="send" size={28} />
              </div>
            </div>

            <div className="mt-6 text-sm font-semibold">
              ابدأ الآن ←
            </div>
          </button>

          {/* RECEIVE */}
          <button
            type="button"
            onClick={() => {
              setShowReceivePanel((current) => !current);
              setReceiveError("");
              setReceiveSuccess("");
            }}
            className={`group rounded-2xl border p-6 text-right shadow-sm transition hover:-translate-y-1 hover:shadow-lg ${
              darkMode
                ? "border-slate-800 bg-[#111827] hover:bg-[#172033]"
                : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3
                  className={`text-xl font-bold ${
                    darkMode
                      ? "text-white"
                      : "text-slate-900"
                  }`}
                >
                  استلام حوالة
                </h3>

                <p
                  className={`mt-2 text-sm ${
                    darkMode
                      ? "text-slate-400"
                      : "text-slate-500"
                  }`}
                >
                  البحث عن حوالة والتحقق من المستلم
                </p>
              </div>

              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-green-50 text-slate-700">
                <AppIcon name="wallet" size={28} />
              </div>
            </div>

            <div
              className={`mt-6 text-sm font-semibold ${
                darkMode
                  ? "text-slate-300"
                  : "text-slate-700"
              }`}
            >
              البحث عن حوالة ←
            </div>
          </button>
        </section>


        {/* =========================
            RECEIVE TRANSFER
        ========================= */}

        {showReceivePanel && (
          <section className="mt-6">
            <div
              className={`rounded-3xl border p-6 shadow-sm sm:p-8 ${
                darkMode
                  ? "border-slate-800 bg-[#111827]"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <h3
                    className={`text-xl font-bold ${
                      darkMode
                        ? "text-white"
                        : "text-slate-900"
                    }`}
                  >
                    <><AppIcon name="package" size={20} /> استلام حوالة</>
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    البحث عن الحوالة، التحقق من هوية المستلم، ثم تسليمها.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowReceivePanel(false)}
                  className={`rounded-xl px-3 py-2 text-sm font-semibold ${
                    darkMode
                      ? "bg-slate-800 text-slate-200 hover:bg-slate-700"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  إغلاق
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-[1fr_auto]">
                <input
                  value={receiveReference}
                  onChange={(event) =>
                    setReceiveReference(event.target.value)
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void searchReceiveTransfer();
                    }
                  }}
                  placeholder="أدخل رقم الحوالة مثل TR-..."
                  className={`w-full rounded-xl border px-4 py-3 outline-none ${
                    darkMode
                      ? "border-slate-700 bg-slate-800 text-white placeholder:text-slate-500"
                      : "border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                  }`}
                />

                <button
                  type="button"
                  onClick={() => void searchReceiveTransfer()}
                  disabled={receiveLoading}
                  className={`rounded-xl px-6 py-3 font-semibold text-white ${
                    receiveLoading
                      ? "cursor-not-allowed bg-slate-500"
                      : "bg-[#26364F] hover:bg-[#314563]"
                  }`}
                >
                  {receiveLoading ? "جاري البحث..." : <><AppIcon name="search" size={16} /> بحث</>}
                </button>
              </div>

              {receiveError && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-600">
                  {receiveError}
                </div>
              )}

              {receiveSuccess && (
                <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-600">
                  {receiveSuccess}
                </div>
              )}

              {receiveTransfer && (
                <div className="mt-6 space-y-5">
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border p-4">
                      <p className="text-xs text-slate-400">رقم الحوالة</p>
                      <p className="mt-1 font-bold break-all">
                        {receiveTransfer.reference}
                      </p>
                    </div>

                    <div className="rounded-2xl border p-4">
                      <p className="text-xs text-slate-400">الحالة</p>
                      <p className="mt-1 font-bold">
                        {getTransferStatusLabel(receiveTransfer.status)}
                      </p>
                    </div>

                    <div className="rounded-2xl border p-4">
                      <p className="text-xs text-slate-400">المبلغ</p>
                      <p className="mt-1 font-bold">
                        {String(receiveTransfer.amount)} {receiveTransfer.currency}
                      </p>
                    </div>

                    <div className="rounded-2xl border p-4">
                      <p className="text-xs text-slate-400">الإجمالي</p>
                      <p className="mt-1 font-bold">
                        {String(receiveTransfer.totalAmount)} {receiveTransfer.currency}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 lg:grid-cols-3">
                    <div className="rounded-2xl border p-5">
                      <h4 className="font-bold flex items-center gap-2"><AppIcon name="user" size={18} /> المرسل</h4>
                      <p className="mt-3 text-sm">{receiveTransfer.sender?.fullName ?? "غير متوفر"}</p>
                      <p className="mt-1 text-sm text-slate-400">{receiveTransfer.sender?.phone ?? "غير متوفر"}</p>
                    </div>

                    <div className="rounded-2xl border p-5">
                      <h4 className="font-bold flex items-center gap-2"><AppIcon name="user" size={18} /> المستلم</h4>
                      <p className="mt-3 text-sm">{receiveTransfer.receiver?.fullName ?? "غير متوفر"}</p>
                      <p className="mt-1 text-sm text-slate-400">{receiveTransfer.receiver?.phone ?? "غير متوفر"}</p>
                      {receiveTransfer.receiver?.nationalId && (
                        <p className="mt-1 text-sm text-slate-400">
                          رقم الهوية: {receiveTransfer.receiver.nationalId}
                        </p>
                      )}
                    </div>

                    <div className="rounded-2xl border p-5">
                      <h4 className="font-bold flex items-center gap-2">
                        <AppIcon name="building" size={18} /> مكتب التسليم
                      </h4>

                      {receiveTransfer.deliveryOffice?.name ? (
                        <>
                          <p className="mt-3 text-sm">
                            {receiveTransfer.deliveryOffice.name}
                          </p>

                          {receiveTransfer.deliveryOffice.city?.name && (
                            <p className="mt-1 text-sm text-slate-400">
                              {receiveTransfer.deliveryOffice.city.name}
                              {receiveTransfer.deliveryOffice.city.country?.name
                                ? ` - ${receiveTransfer.deliveryOffice.city.country.name}`
                                : ""}
                            </p>
                          )}

                          {receiveTransfer.deliveryOffice.address && (
                            <p className="mt-1 text-sm text-slate-400">
                              <AppIcon name="mapPin" size={14} />{" "}
                              {receiveTransfer.deliveryOffice.address}
                            </p>
                          )}

                          {receiveTransfer.deliveryOffice.phone && (
                            <p className="mt-1 text-sm text-slate-400">
                              <AppIcon name="phone" size={14} />{" "}
                              {receiveTransfer.deliveryOffice.phone}
                            </p>
                          )}
                        </>
                      ) : (
                        <p className="mt-3 text-sm text-red-500">
                          لم يتم العثور على بيانات مكتب التسليم لهذه الحوالة
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border p-5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h4 className="font-bold flex items-center gap-2">
                          <AppIcon name="package" size={18} /> استلام الحوالة في المكتب
                        </h4>
                        <p className="mt-1 text-sm text-slate-400">
                          يجب تسجيل وصول الحوالة إلى المكتب قبل التحقق من هوية المستلم.
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          receiveTransfer.status === "ARRIVED_AT_OFFICE"
                            ? "bg-green-50 text-green-700"
                            : receiveTransfer.status === "IN_TRANSIT"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {receiveTransfer.status === "ARRIVED_AT_OFFICE"
                          ? "وصلت للمكتب ✓"
                          : receiveTransfer.status === "IN_TRANSIT"
                          ? "في الطريق"
                          : receiveTransfer.status === "PENDING"
                          ? "بانتظار الإرسال"
                          : receiveTransfer.status === "COMPLETED"
                          ? "تم التسليم"
                          : "ملغاة"}
                      </span>
                    </div>

                    {receiveTransfer.status === "IN_TRANSIT" && (
                      <button
                        type="button"
                        onClick={() => void arriveTransferAtOffice()}
                        disabled={receiveArriving}
                        className={`mt-5 w-full rounded-xl px-6 py-3.5 font-bold text-white transition ${
                          receiveArriving
                            ? "cursor-not-allowed bg-slate-500"
                            : "bg-blue-600 hover:bg-blue-700"
                        }`}
                      >
                        {receiveArriving
                          ? "جاري تسجيل الاستلام..."
                          : "📦 استلام الحوالة في المكتب"}
                      </button>
                    )}

                    {receiveTransfer.status === "PENDING" && (
                      <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-700">
                        ⏳ الحوالة لم تُرسل إلى الطريق بعد. يجب على المكتب المرسل إرسالها أولاً.
                      </div>
                    )}

                    {receiveTransfer.status === "ARRIVED_AT_OFFICE" && (
                      <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700">
                        ✅ تم تسجيل وصول الحوالة إلى مكتب التسليم. يمكنك الآن متابعة التحقق من الهوية.
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border p-5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h4 className="font-bold flex items-center gap-2"><AppIcon name="camera" size={18} /> التحقق من هوية المستلم</h4>
                        <p className="mt-1 text-sm text-slate-400">
                          ارفع صورة الهوية بعد وصول الحوالة إلى المكتب.
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          receiveTransfer.receiverIdentityVerified
                            ? "bg-green-50 text-green-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {receiveTransfer.receiverIdentityVerified
                          ? "تم التحقق ✓"
                          : "بانتظار التحقق"}
                      </span>
                    </div>

                    {receiveTransfer.status === "ARRIVED_AT_OFFICE" &&
                      !receiveTransfer.receiverIdentityVerified && (
                        <div className="mt-5 space-y-4">
                          <div className="grid gap-4 md:grid-cols-[1fr_auto]">
                            <div>
                              <input
                                id="receiver-identity-file"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleIdentityFileChange}
                                className="sr-only"
                              />

                              <label
                                htmlFor="receiver-identity-file"
                                className={`flex min-h-16 w-full cursor-pointer items-center justify-between gap-4 rounded-xl border px-4 py-3 text-sm transition ${
                                  darkMode
                                    ? "border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700"
                                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                                }`}
                              >
                                <span className="flex items-center gap-3">
                                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-slate-700">
                                    <AppIcon name="camera" size={20} />
                                  </span>
                                  <span>
                                    <span className="block font-semibold">
                                      {identityFile
                                        ? identityFile.name
                                        : "اختيار صورة الهوية"}
                                    </span>
                                    <span className="mt-1 block text-xs text-slate-400">
                                      JPG / PNG / WEBP — حتى 5 ميغابايت
                                    </span>
                                  </span>
                                </span>

                                <span className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white">
                                  اختيار
                                </span>
                              </label>
                            </div>

                            <button
                              type="button"
                              onClick={() => void verifyReceiverIdentity()}
                              disabled={identityUploading || !identityFile}
                              className={`rounded-xl px-6 py-3 font-semibold text-white transition ${
                                identityUploading || !identityFile
                                  ? "cursor-not-allowed bg-slate-500"
                                  : "bg-green-600 hover:bg-green-700"
                              }`}
                            >
                              {identityUploading
                                ? "جاري الرفع..."
                                : "رفع والتحقق"}
                            </button>
                          </div>
                        </div>
                      )}

                    {receiveTransfer.status !== "ARRIVED_AT_OFFICE" &&
                      receiveTransfer.status !== "COMPLETED" && (
                        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-700">
                          ⏳ لا يمكن رفع الهوية قبل وصول الحوالة إلى مكتب التسليم.
                        </div>
                      )}

                    {identityPreviewUrl && (
                      <div className="mt-5">
                        <p className="mb-2 text-sm font-semibold">معاينة الهوية</p>
                        <img
                          src={identityPreviewUrl}
                          alt="معاينة هوية المستلم"
                          className="max-h-64 rounded-xl border object-contain"
                        />
                      </div>
                    )}

                    {receiveTransfer.receiverIdentityVerified && (
                      <div className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-700">
                        ✅ تم تسجيل التحقق من هوية المستلم.
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="text-sm text-slate-400">
                      {receiveTransfer.status === "COMPLETED"
                        ? "الحوالة تم تسليمها وأصبحت خارج عهدة المكتب."
                        : receiveTransfer.status === "ARRIVED_AT_OFFICE" && receiveTransfer.receiverIdentityVerified
                        ? "الحوالة جاهزة للتسليم."
                        : receiveTransfer.status === "IN_TRANSIT"
                        ? "استلم الحوالة في المكتب أولاً لتسجيل وصولها."
                        : "التسليم متاح بعد وصول الحوالة والتحقق من الهوية."}
                    </div>

                    <button
                      type="button"
                      onClick={() => void completeReceiveTransfer()}
                      disabled={
                        receiveCompleting ||
                        receiveTransfer.status !== "ARRIVED_AT_OFFICE" ||
                        !receiveTransfer.receiverIdentityVerified
                      }
                      className={`rounded-xl px-7 py-3.5 font-bold text-white ${
                        receiveCompleting ||
                        receiveTransfer.status !== "ARRIVED_AT_OFFICE" ||
                        !receiveTransfer.receiverIdentityVerified
                          ? "cursor-not-allowed bg-slate-500"
                          : "bg-[#1f7a4d] hover:bg-[#17613c]"
                      }`}
                    >
                      {receiveCompleting
                        ? "جاري التسليم..."
                        : receiveTransfer.status === "COMPLETED"
                        ? "✅ تم التسليم"
                        : <><AppIcon name="money" size={16} /> تسليم الحوالة</>}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* =========================
            MANAGER / ACCOUNTANT
        ========================= */}

        {(isManager || isAccountant) && (
          <section className="mt-6">
            <div
              className={`rounded-3xl border p-6 ${
                darkMode
                  ? "border-slate-800 bg-[#111827]"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="mb-6">
                <h3
                  className={`text-xl font-bold ${
                    darkMode
                      ? "text-white"
                      : "text-slate-900"
                  }`}
                >
                  أدوات العمل
                </h3>

                <p className="mt-1 text-sm text-slate-400">
                  الأدوات المتاحة حسب صلاحية الحساب
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                {canManageTransfers && (
                  <button
                    type="button"
                    className={`rounded-2xl border p-5 text-right transition hover:-translate-y-1 hover:shadow-md ${
                      darkMode
                        ? "border-slate-700 bg-slate-800/70"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <div className="text-2xl">
                      <AppIcon name="transfer" size={22} />
                    </div>

                    <h4
                      className={`mt-4 font-bold ${
                        darkMode
                          ? "text-white"
                          : "text-slate-900"
                      }`}
                    >
                      إدارة الحوالات
                    </h4>

                    <p className="mt-1 text-sm text-slate-400">
                      مراجعة وتعديل ومتابعة الحوالات
                    </p>
                  </button>
                )}

                {canManageBalances && (
                  <button
                    type="button"
                    onClick={() => router.push("/balances")}
                    className={`rounded-2xl border p-5 text-right transition hover:-translate-y-1 hover:shadow-md ${
                      darkMode
                        ? "border-slate-700 bg-slate-800/70"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <div className="text-2xl">
                      <AppIcon name="wallet" size={28} />
                    </div>

                    <h4
                      className={`mt-4 font-bold ${
                        darkMode
                          ? "text-white"
                          : "text-slate-900"
                      }`}
                    >
                      الأرصدة والحركات
                    </h4>

                    <p className="mt-1 text-sm text-slate-400">
                      متابعة وإدارة الحركات المالية
                    </p>
                  </button>
                )}

                {canViewReports && (
                  <button
                    type="button"
                    className={`rounded-2xl border p-5 text-right transition hover:-translate-y-1 hover:shadow-md ${
                      darkMode
                        ? "border-slate-700 bg-slate-800/70"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <div className="text-2xl">
                      <AppIcon name="chart" size={22} />
                    </div>

                    <h4
                      className={`mt-4 font-bold ${
                        darkMode
                          ? "text-white"
                          : "text-slate-900"
                      }`}
                    >
                      التقارير
                    </h4>

                    <p className="mt-1 text-sm text-slate-400">
                      تقارير العمليات والأرصدة
                    </p>
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* =========================
            AGENT
        ========================= */}

        {isAgent && (
          <section className="mt-6">
            <div
              className={`rounded-3xl border p-6 ${
                darkMode
                  ? "border-slate-800 bg-[#111827]"
                  : "border-slate-200 bg-white"
              }`}
            >
              <h3
                className={`text-xl font-bold ${
                  darkMode
                    ? "text-white"
                    : "text-slate-900"
                }`}
              >
                أدوات الموظف
              </h3>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">

                <button
                  type="button"
                  className={`rounded-2xl border p-5 text-right ${
                    darkMode
                      ? "border-slate-700 bg-slate-800/70"
                      : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <div className="text-2xl">
                    <AppIcon name="users" size={22} />
                  </div>

                  <h4
                    className={`mt-4 font-bold ${
                      darkMode
                        ? "text-white"
                        : "text-slate-900"
                    }`}
                  >
                    العملاء
                  </h4>

                  <p className="mt-1 text-sm text-slate-400">
                    البحث عن العملاء وإدارة بياناتهم
                  </p>
                </button>

                <button
                  type="button"
                  className={`rounded-2xl border p-5 text-right ${
                    darkMode
                      ? "border-slate-700 bg-slate-800/70"
                      : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <div className="text-2xl">
                    <AppIcon name="clipboard" size={22} />
                  </div>

                  <h4
                    className={`mt-4 font-bold ${
                      darkMode
                        ? "text-white"
                        : "text-slate-900"
                    }`}
                  >
                    سجل العمليات
                  </h4>

                  <p className="mt-1 text-sm text-slate-400">
                    العمليات التي قام بها الموظف
                  </p>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* =========================
            ADMIN
        ========================= */}

        {isAdmin && (
          <section className="mt-6">
            <div
              className={`rounded-3xl border p-6 shadow-sm ${
                darkMode
                  ? "border-slate-800 bg-[#111827]"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-slate-700">
                  ⚙️
                </div>

                <div>
                  <h3
                    className={`text-xl font-bold ${
                      darkMode
                        ? "text-white"
                        : "text-slate-900"
                    }`}
                  >
                    إدارة النظام
                  </h3>

                  <p className="mt-1 text-sm text-slate-400">
                    جميع صلاحيات مسؤول النظام
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                {/* OFFICES */}
                <button
                  type="button"
                  onClick={() =>
                    router.push("/delivery-offices")
                  }
                  className={`rounded-2xl border p-5 text-right transition hover:-translate-y-1 hover:shadow-md ${
                    darkMode
                      ? "border-slate-700 bg-slate-800/70 hover:bg-slate-800"
                      : "border-slate-200 bg-slate-50 hover:bg-white"
                  }`}
                >
                  <div className="text-2xl">
                    <AppIcon name="building" size={22} />
                  </div>

                  <h4
                    className={`mt-4 font-bold ${
                      darkMode
                        ? "text-white"
                        : "text-slate-900"
                    }`}
                  >
                    مكاتب التسليم
                  </h4>

                  <p className="mt-1 text-sm text-slate-400">
                    إضافة وتعديل وتعطيل مكاتب الشركة
                  </p>
                </button>

                {/* USERS */}
                <button
                  type="button"
                  onClick={() =>
                    router.push("/users")
                  }
                  className={`rounded-2xl border p-5 text-right transition hover:-translate-y-1 hover:shadow-md ${
                    darkMode
                      ? "border-slate-700 bg-slate-800/70 hover:bg-slate-800"
                      : "border-slate-200 bg-slate-50 hover:bg-white"
                  }`}
                >
                  <div className="text-2xl">
                    <AppIcon name="users" size={22} />
                  </div>

                  <h4
                    className={`mt-4 font-bold ${
                      darkMode
                        ? "text-white"
                        : "text-slate-900"
                    }`}
                  >
                    المستخدمون والصلاحيات
                  </h4>

                  <p className="mt-1 text-sm text-slate-400">
                    إضافة المستخدم وتحديد الـRole
                  </p>
                </button>

                {/* BALANCES */}
                <button
                  type="button"
                  onClick={() => router.push("/balances")}
                  className={`rounded-2xl border p-5 text-right transition hover:-translate-y-1 hover:shadow-md ${
                    darkMode
                      ? "border-slate-700 bg-slate-800/70 hover:bg-slate-800"
                      : "border-slate-200 bg-slate-50 hover:bg-white"
                  }`}
                >
                  <div className="text-2xl">
                    <AppIcon name="wallet" size={28} />
                  </div>

                  <h4
                    className={`mt-4 font-bold ${
                      darkMode
                        ? "text-white"
                        : "text-slate-900"
                    }`}
                  >
                    إدارة الأرصدة
                  </h4>

                  <p className="mt-1 text-sm text-slate-400">
                    إضافة وسحب ومتابعة الأرصدة
                  </p>
                </button>

                {/* LOCATIONS */}
          <button
            type="button"
            onClick={() => router.push("/countries")}
            className={`rounded-2xl border p-5 text-right transition hover:-translate-y-1 hover:shadow-md ${
              darkMode
                ? "border-slate-700 bg-slate-800/70 hover:bg-slate-800"
                : "border-slate-200 bg-slate-50 hover:bg-white"
            }`}
          >
            <div className="text-2xl">
              <AppIcon name="globe" size={22} />
            </div>

            <h4
              className={`mt-4 font-bold ${
                darkMode
                  ? "text-white"
                  : "text-slate-900"
              }`}
            >
              الدول والمدن
            </h4>

            <p className="mt-1 text-sm text-slate-400">
              إدارة الدول والمناطق
            </p>
          </button> 
                          {/* CURRENCIES */}
                <button
                  type="button"
                  className={`rounded-2xl border p-5 text-right transition hover:-translate-y-1 hover:shadow-md ${
                    darkMode
                      ? "border-slate-700 bg-slate-800/70 hover:bg-slate-800"
                      : "border-slate-200 bg-slate-50 hover:bg-white"
                  }`}
                >
                  <div className="text-2xl">
                    <AppIcon name="currency" size={22} />
                  </div>

                  <h4
                    className={`mt-4 font-bold ${
                      darkMode
                        ? "text-white"
                        : "text-slate-900"
                    }`}
                  >
                    العملات وأسعار الصرف
                  </h4>

                  <p className="mt-1 text-sm text-slate-400">
                    إدارة العملات وأسعار الصرف
                  </p>
                </button>

                {/* TRANSFERS */}
                <button
                  type="button"
                  className={`rounded-2xl border p-5 text-right transition hover:-translate-y-1 hover:shadow-md ${
                    darkMode
                      ? "border-slate-700 bg-slate-800/70 hover:bg-slate-800"
                      : "border-slate-200 bg-slate-50 hover:bg-white"
                  }`}
                >
                  <div className="text-2xl">
                    <AppIcon name="transfer" size={22} />
                  </div>

                  <h4
                    className={`mt-4 font-bold ${
                      darkMode
                        ? "text-white"
                        : "text-slate-900"
                    }`}
                  >
                    إدارة الحوالات
                  </h4>

                  <p className="mt-1 text-sm text-slate-400">
                    تعديل وإلغاء ومراجعة الحوالات
                  </p>
                </button>
              </div>
            </div>
          </section>
        )}

                {/* =========================
            RECENT TRANSFERS
        ========================= */}

        <section
          className={`mt-6 rounded-2xl border p-5 shadow-sm sm:p-6 ${
            darkMode
              ? "border-slate-800 bg-[#111827]"
              : "border-slate-200 bg-white"
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h3
                className={`text-lg font-bold ${
                  darkMode
                    ? "text-white"
                    : "text-slate-900"
                }`}
              >
                آخر الحوالات
              </h3>

              <p
                className={`mt-1 text-xs ${
                  darkMode
                    ? "text-slate-400"
                    : "text-slate-500"
                }`}
              >
                آخر العمليات المالية
              </p>
            </div>

            <button
              type="button"
              onClick={() => router.push("/sent-transfers")}
              className={`text-sm font-semibold hover:underline ${
                darkMode
                  ? "text-slate-300"
                  : "text-slate-700"
              }`}
            >
              عرض الكل
            </button>
          </div>

          {allTransfers.length === 0 ? (
            <div className="py-14 text-center">
              <div
                className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-3xl ${
                  darkMode
                    ? "bg-slate-800"
                    : "bg-slate-100"
                }`}
              >
                <AppIcon name="inbox" size={28} />
              </div>

              <p
                className={`mt-4 font-semibold ${
                  darkMode
                    ? "text-slate-200"
                    : "text-slate-700"
                }`}
              >
                لا توجد حوالات حتى الآن
              </p>

              <p className="mt-1 text-sm text-slate-400">
                ستظهر عملياتك الأخيرة هنا
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {allTransfers.slice(0, 5).map((transfer) => (
                <div
                  key={transfer.id}
                  className={`rounded-2xl border p-4 ${
                    darkMode
                      ? "border-slate-800 bg-slate-900/40"
                      : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold">
                          {transfer.reference}
                        </span>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                            transfer.status === "COMPLETED"
                              ? "bg-green-50 text-green-700"
                              : transfer.status === "CANCELLED"
                              ? "bg-red-50 text-red-700"
                              : transfer.status === "ARRIVED_AT_OFFICE"
                              ? "bg-blue-50 text-blue-700"
                              : transfer.status === "IN_TRANSIT"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {transfer.status === "COMPLETED"
                            ? "تم التسليم"
                            : transfer.status === "CANCELLED"
                            ? "ملغاة"
                            : transfer.status === "ARRIVED_AT_OFFICE"
                            ? "وصلت للمكتب"
                            : transfer.status === "IN_TRANSIT"
                            ? "في الطريق"
                            : "معلقة"}
                        </span>
                      </div>

                      <p className="mt-2 text-sm text-slate-400">
                        {transfer.sender.fullName} ← {transfer.receiver.fullName}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        مكتب التسليم: {transfer.deliveryOffice.name}
                        {transfer.deliveryOffice.city?.name
                          ? ` — ${transfer.deliveryOffice.city.name}`
                          : ""}
                        {transfer.deliveryOffice.city?.country?.name
                          ? ` — ${transfer.deliveryOffice.city.country.name}`
                          : ""}
                      </p>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-lg font-bold">
                        {Number(transfer.amount).toFixed(2)} {transfer.currency}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        عمولة: {Number(transfer.fee).toFixed(2)} {transfer.currency}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* FOOTER */}
      <footer
        className={`border-t px-4 py-6 text-center text-xs ${
          darkMode
            ? "border-slate-800 text-slate-500"
            : "border-slate-200 text-slate-400"
        }`}
      >
        نظام إدارة الحوالات © 2026
      </footer>
    </main>
  );
}