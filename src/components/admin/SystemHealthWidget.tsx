import { Globe, HardDrive, Bell, Database, Zap } from "lucide-react"

export function SystemHealthWidget() {
  return (
    <div className="bg-white dark:bg-slate-900/70 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-sm">
      <div className="bg-gray-50 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-800 px-5 py-3.5 flex items-center justify-between">
        <div className="flex items-center">
          <span className="text-brand-500 font-bold mr-2">◆</span>
          <h3 className="font-bold text-gray-900 dark:text-slate-100 text-xs tracking-wider uppercase">System Services Status</h3>
        </div>
        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/40">
          All Operational
        </span>
      </div>
      <div className="divide-y divide-gray-100 dark:divide-slate-800/50">
        <div className="p-3.5 px-5 flex items-center justify-between">
          <div className="flex items-center">
            <Globe className="w-4 h-4 text-slate-400 mr-3" />
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Next.js Web Portal</span>
          </div>
          <div className="flex items-center space-x-3">
            <span className="flex items-center text-xs text-green-600 dark:text-green-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-green-500 mr-1.5 animate-pulse"></span>
              Online
            </span>
          </div>
        </div>

        <div className="p-3.5 px-5 flex items-center justify-between">
          <div className="flex items-center">
            <HardDrive className="w-4 h-4 text-slate-400 mr-3" />
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Google Drive API</span>
          </div>
          <div className="flex items-center space-x-3">
            <span className="flex items-center text-xs text-green-600 dark:text-green-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-green-500 mr-1.5"></span>
              Connected
            </span>
          </div>
        </div>

        <div className="p-3.5 px-5 flex items-center justify-between">
          <div className="flex items-center">
            <Database className="w-4 h-4 text-slate-400 mr-3" />
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">PostgreSQL Database</span>
          </div>
          <div className="flex items-center space-x-3">
            <span className="flex items-center text-xs text-green-600 dark:text-green-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-green-500 mr-1.5"></span>
              Healthy
            </span>
          </div>
        </div>

        <div className="p-3.5 px-5 flex items-center justify-between">
          <div className="flex items-center">
            <Bell className="w-4 h-4 text-slate-400 mr-3" />
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Push Notifications (FCM)</span>
          </div>
          <div className="flex items-center space-x-3">
            <span className="flex items-center text-xs text-green-600 dark:text-green-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-green-500 mr-1.5"></span>
              Ready
            </span>
          </div>
        </div>

        <div className="p-3.5 px-5 flex items-center justify-between">
          <div className="flex items-center">
            <Zap className="w-4 h-4 text-slate-400 mr-3" />
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Edge & SWR Cache</span>
          </div>
          <div className="flex items-center space-x-3">
            <span className="flex items-center text-xs text-green-600 dark:text-green-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-green-500 mr-1.5"></span>
              Active
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
