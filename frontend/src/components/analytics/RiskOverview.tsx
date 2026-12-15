/**
 * [Dự báo thôi việc ML] Biểu đồ và thẻ tổng quan mức độ rủi ro nghỉ việc của toàn công ty theo phòng ban.
 * @author nat
 */
import type { AttritionOverviewData } from '../../api/analytics';

// [nat] Component giao diện RiskOverview (rủi ro nghỉ việc Overview)
export function RiskOverview({ data }: {data: AttritionOverviewData}) {
  const history = data.riskHistory ?? [];
  return <div className="grid min-w-0 gap-5 xl:grid-cols-2">
    <section className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-6">
      <h3 className="font-semibold">Tỷ lệ nhân sự có nguy cơ cao</h3>
      <p className="text-sm text-muted mt-1">Lần phân tích cuối mỗi tháng · Dấu gạch ngang thể hiện tháng thiếu dữ liệu.</p>
      {history.length ? <div className="mt-5 grid grid-cols-6 gap-1 text-center text-xs tabular-nums">
        {history.map(({month,high,total})=>{
          const percent = total && high !== null ? Math.round(high/total*100) : null;
          return <div key={month} className="min-w-0">
            <div className="font-semibold">{percent===null?'—':percent+'%'}</div>
            <div className="mx-auto my-2 flex h-24 max-w-8 items-end overflow-hidden rounded-md bg-surface-2">
              {percent!==null && <div className="w-full bg-primary rounded-t-md" style={{height:percent+'%'}} />}
            </div>
            <time dateTime={month}>{month.slice(5)}/{month.slice(2,4)}</time>
            {percent!==null && <div className="text-muted break-all">{high}/{total}</div>}
          </div>;
        })}
      </div> : <p className="mt-5 text-sm">Chưa có lịch sử phân tích.</p>}
    </section>
    <section className="min-w-0 rounded-2xl border border-line bg-surface p-4 sm:p-6">
      <h3 className="font-semibold">Bản đồ nhiệt theo phòng ban</h3>
      <p className="text-sm text-muted mt-1">Tỷ lệ trong từng phòng. Màu đậm hơn khi tỷ lệ cao hơn.</p>
      {data.departmentBreakdown.length ? <div className="max-h-64 overflow-y-auto mt-3">
        <table className="w-full table-fixed border-separate border-spacing-1 text-xs">
          <thead><tr><th scope="col" className="w-2/5 text-left">Phòng ban</th><th scope="col">Cao</th><th scope="col">Vừa</th><th scope="col">Thấp</th></tr></thead>
          <tbody>{data.departmentBreakdown.map(dept=><tr key={dept.departmentId || dept.departmentName}>
            <th scope="row" className="text-left font-medium break-words">{dept.departmentName}</th>
            {[dept.highRiskCount,dept.mediumRiskCount,dept.lowRiskCount].map((n,i)=>{
              const ratio=dept.totalEmployees ? n/dept.totalEmployees : 0;
              return <td key={i} className="rounded-lg py-3 text-center font-semibold" style={{backgroundColor:'rgb('+['244 63 94','245 158 11','20 184 166'][i]+' / '+(0.06+ratio*0.26)+')'}}>
                {dept.totalEmployees ? Math.round(ratio*100)+'%' : '—'}
              </td>;
            })}
          </tr>)}</tbody>
        </table>
      </div> : <p className="mt-4 text-sm">Chưa có dữ liệu phòng ban.</p>}
    </section>
  </div>;
}
