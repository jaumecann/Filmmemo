import { useState, useEffect } from "react";
import React from "react";
import FilmrecordContext from "../../shared/context/records-context";
import classes from './Months.module.css';

export const Months = () =>{

    const [monthsData, setMonthsData] = useState([]);
    const [monthsDetailData, setMonthsDetailData] = useState([]);
    const context = React.useContext(FilmrecordContext);
    const [expandedYears, setExpandedYears] = useState([]);

    const transformMonths = (month) => {
        const months = {
            "01": "January",
            "02": "February",
            "03": "March",
            "04": "April",
            "05": "May",
            "06": "June",
            "07": "July",
            "08": "August",
            "09": "September",
            "10": "October",
            "11": "November",
            "12": "December"
          };

          const result = months[month];
          return result;
    }

    useEffect(()=>{
        const processData = async () => {
   
            let totals = {};
            let totalsIncluding2004 = {};
            let breakdown = {};
            let days_data;

            if(context.days_collection.length > 0){
                days_data = context.days_collection
            } else {
                const response = await fetch('http://localhost:5000/api/days/dateinsight');
                days_data = await response.json();
                context.updateDays(days_data);
            }

            for(let day of days_data){
                const month = day.day_month.slice(0,2);
                //si hi ha algun dia que suma una barbaritat vol dir que aquell dia es va votar en massa -> es modifica
                const recordCount = day.record_count > 100 ? 10 : day.record_count;
                totalsIncluding2004[month] = (totalsIncluding2004[month] || 0) + recordCount;
                const years_for_day = day.years_for_day.split(',');
                const allyears = years_for_day.map(y => y.trim());
                const countFrom2004 = allyears.filter(year => year === '2004').length;
                const totalWithout2004 = Math.max(0, recordCount - countFrom2004);
                totals[month] = (totals[month] || 0) + totalWithout2004;

                for(let year of allyears){
                    if (breakdown[year]){
                        breakdown[year][month] ? breakdown[year][month] += 1 : breakdown[year][month] = 1
                    } else {
                        breakdown[year] = {};
                        breakdown[year][month] = 1
                    }
                }
            }

            let detail= Object.entries(breakdown).map(([year,months]) => {
                const monthEntries = Array.from({ length: 12 }, (_, index) => {
                    const month = String(index + 1).padStart(2, '0');
                    return { month, totals: months[month] || 0 };
                });
                return {year, monthEntries}}
            )
            const winningYears = {};
            const currentYear = new Date().getFullYear();
            for (const year of detail) {
                if (Number(year.year) === currentYear) {
                    continue;
                }

                const highestMonthlyTotal = Math.max(...year.monthEntries.map((entry) => entry.totals));
                for (const month of year.monthEntries) {
                    if (month.totals === highestMonthlyTotal) {
                        winningYears[month.month] = [...(winningYears[month.month] || []), year.year];
                    }
                }
            }
            setMonthsData(Object.entries(totals).map(([month,totals]) => {
                return {
                    month,
                    totals,
                    totalIncluding2004: totalsIncluding2004[month],
                    winningYears: winningYears[month] || [],
                    winningCount: (winningYears[month] || []).length,
                };
            }));
            console.log(detail)
            setMonthsDetailData(detail)
        }
        processData();
    },[context])

    const toggleYear = (year) => {
        setExpandedYears((prevExpandedYears) =>
          prevExpandedYears.includes(year)
            ? prevExpandedYears.filter((y) => y !== year) 
            : [...prevExpandedYears, year] 
        );
      };
    
    return (
        <React.Fragment>
            <div
                className={classes.monthbox}
                style={{
                    marginBottom: `${Math.ceil(Math.max(...monthsData.map((month) => month.winningCount), 0) / 5) * 24}px`,
                }}
            >
                {monthsData.sort(function(a, b){return a.month - b.month}).map((m,i) => (
                    
                    <div key={m.month} className={classes.monthColumn}>
                        <div className={classes.graphic} 
                        style={{
                        height:`${m.totals/2}px`,
                        border:"solid 1px #dea918",
                        padding:"5px",
                        boxShadow: "2px 0px 3px #b96c36",
                    }}>    
                    {m.totals}                 
                        </div>
                        <div style={{textAlign:"center", fontFamily:"Racing Sans One"}}>{transformMonths(m.month)}</div>
                        <div style={{textAlign:"center", fontFamily:"Racing Sans One"}}>({m.totalIncluding2004})</div>
                        {m.winningCount > 0 && (
                            <div
                                className={classes.monthWins}
                                role="img"
                                aria-label={`${m.winningCount} ${m.winningCount === 1 ? 'año ganador' : 'años ganadores'}`}
                            >
                                {m.winningYears.map((year) => (
                                    <span key={year} className={classes.trophyCup} title={`Año ganador: ${year}`} aria-hidden="true">
                                        <span className={classes.trophyBowl}></span>
                                        <span className={classes.trophyStem}></span>
                                        <span className={classes.trophyBase}></span>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                ))}
            </div>
            <div >
                {monthsDetailData.sort(function(a, b){return b.year - a.year}).map((data) => {
                    const highestMonthlyTotal = Math.max(...data.monthEntries.map((entry) => entry.totals));

                    return (
                        <div key={data.year} className={classes.yearblock}>
                            <div onClick={()=>toggleYear(data.year)}>
                            {data.year}
                            </div>
                            {expandedYears.includes(data.year) && (
                                <div className={classes.monthbox}>
                                {data.monthEntries.sort(function(a, b){return a.month - b.month}).map((m,i) => (
                                    <div key={m.month}>
                                        <div
                                            className={`${classes.graphic2} ${m.totals === highestMonthlyTotal ? classes.highestMonth : ''}`}
                                            style={{
                                                height:`${m.totals*2}px`,
                                                border:"solid 1px #ad7f02",
                                                padding: m.totals === 0 ? 0 : "5px",
                                                boxShadow: "2px 0px 3px #b96c36",
                                            }}>
                                        </div>
                                        <div style={{textAlign:"center", fontFamily:"Racing Sans One"}}>{transformMonths(m.month)}</div>
                                        <div style={{textAlign:"center", fontFamily:"Racing Sans One"}}>  ({m.totals}) </div>
                                    </div>
                                ))}
                            </div>
                        )}
                        </div>
                    );
                }
                )}
            </div>
        </React.Fragment>
    )
}