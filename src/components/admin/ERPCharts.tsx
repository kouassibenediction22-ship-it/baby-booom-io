import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { formatFCFA } from "@/lib/erp-utils";

interface ERPChartsProps {
  activeTab: string;
  weeklyChartData: { name: string; CA: number }[];
  monthlyChartData: { name: string; Ventes: number; Dépenses: number }[];
}

const ERPCharts = ({ activeTab, weeklyChartData, monthlyChartData }: ERPChartsProps) => {
  return (
    <>
      {activeTab === "weekly" && weeklyChartData.length > 0 && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h3 className="text-[13px] font-semibold text-gray-800 mb-3">Ventes par jour</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={weeklyChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v: number) => formatFCFA(v)} />
              <Bar dataKey="CA" fill="#2AABEE" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {activeTab === "yearly" && monthlyChartData.length > 0 && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
          <h3 className="text-[13px] font-semibold text-gray-800 mb-3">Ventes vs Dépenses</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={monthlyChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v: number) => formatFCFA(v)} />
              <Legend wrapperStyle={{ fontSize: 10 }} />
              <Line type="monotone" dataKey="Ventes" stroke="#2AABEE" strokeWidth={2} />
              <Line type="monotone" dataKey="Dépenses" stroke="#ef4444" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </>
  );
};

export default ERPCharts;
