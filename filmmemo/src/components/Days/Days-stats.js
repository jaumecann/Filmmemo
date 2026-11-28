
import React, { useEffect, useState, useMemo, useCallback } from 'react';
import classes from './Days-stats.module.css';
import FilmrecordContext from '../../shared/context/records-context';
import { useNavigate } from 'react-router-dom';



export const DayStats = () => {


    const year = useMemo(() => ({
        january: { monthnumber: 1, days: 31 },
        february: { monthnumber: 2, days: 29 },
        march: { monthnumber: 3, days: 31 },
        april: { monthnumber: 4, days: 30 },
        may: { monthnumber: 5, days: 31 },
        june: { monthnumber: 6, days: 30 },
        july: { monthnumber: 7, days: 31 },
        august: { monthnumber: 8, days: 31 },
        september: { monthnumber: 9, days: 30 },
        october: { monthnumber: 10, days: 31 },
        november: { monthnumber: 11, days: 30 },
        december: { monthnumber: 12, days: 31 },
      }), []);


    const [alldays, setAllDays] = useState([]);
    const [sortedDays, setSortedDays] = useState([]);
    const context = React.useContext(FilmrecordContext);
    const [daysByAvg, setDaysByAvg] = useState([]);
    const [selectedDay, setSelectedDay] = useState(null);
    const navigate = useNavigate();

    const wholeYearRecords = useCallback(async () => {
        const response = await fetch (`http://localhost:5000/api/days/dayrecords`);
        const data = await response.json();
        setDaysByAvg(data)
        console.log(data)
    }, []);


    const everyday = alldays.map(day => {
        return <div key={`${day.day}#${day.month}`} className={classes.daybox}></div>
    })

    const months = Object.keys(year)


    const getFilmsForDay = (index, monthInfo) => {
        // Your logic to calculate the number of films for the day based on monthInfo
        // Example: return monthInfo.days * 2;
        return index  // Replace with your logic
    };


    useEffect(()=>{
        const dateInsight = async () => {
            let detailDate = []
             if (context.days_collection.length === 0){
                const response = await fetch('http://localhost:5000/api/days/dateinsight');
                detailDate = await response.json();
                context.updateDays(detailDate);
            } else {
                detailDate = context.days_collection
            }

                const newDays = [];
                let months = Object.keys(year)
                for (const month of months){
                     for(let i = 1; i < year[month].days + 1; i++){
                        const day = i < 10 ? `0${i}` : `${i}`;
                        const monthNumber = year[month].monthnumber < 10 ? `0${year[month].monthnumber}` : `${year[month].monthnumber}`;
    
                        const day_month = `${monthNumber}-${day}`;
                        const entry = detailDate.find((item) => item.day_month === day_month);
    
                        if (!newDays.some(mday => mday.day === i && mday.month === year[month].monthnumber)) {
                            newDays.push({ day: i, month: year[month].monthnumber, totalFilms: entry?.record_count || 0 });
                        }
                    }
                }
        
                // Establece el estado una sola vez
                setSortedDays([...newDays]);
                setAllDays(newDays);
            }
        dateInsight();
        wholeYearRecords();
    },[year, context.days_collection, context.updateDays, wholeYearRecords, context])

    const calculateColor = (totalfilms) => {
        if (totalfilms > 0 && totalfilms <= 5){
            return '#fbf5bf'
        }
        if (totalfilms > 5 && totalfilms <= 10){
            return '#fdee77'
        }
        if (totalfilms > 10 && totalfilms <= 15){
            return '#f2d600'
        }
        if (totalfilms > 15 && totalfilms <= 20){
            return '#ffc02d'
        }
        if (totalfilms > 20 && totalfilms <= 25){
            return '#f9af00'
        }
        if (totalfilms > 25 && totalfilms <= 30){
            return '#f98c00'
        }
        if (totalfilms > 30){
            return '#f75c28'
        }
    }

    const namify = (number) => {
        switch (number){
            case 1 :return 'january'
            case 2 :return 'february'
            case 3 :return 'march'
            case 4 :return 'april'
            case 5 :return 'may'
            case 6 :return 'june'
            case 7 :return 'july'
            case 8 :return 'august'
            case 9 :return 'september'
            case 10 :return 'october'
            case 11:return 'november'
            case 12 :return 'december'
            default: return 'error';
        }
    }

    const calculateMonthColor = (month) => {
        switch (month){
            case 1: return '#cce7ff'; // Azul claro
            case 2: return '#b3d9ff'; // Azul medio
            case 3: return '#99ccff'; // Azul pastel
            case 4: return '#ccffcc'; // Verde claro
            case 5: return '#b3ffb3'; // Verde medio
            case 6: return '#99ff99'; // Verde pastel
            case 7: return '#ffcccc'; // Rosa claro
            case 8: return '#ffb3b3'; // Rosa medio
            case 9: return '#ff9999'; // Rosa pastel
            case 10: return '#e6ccff'; // Lila claro
            case 11: return '#d9b3ff'; // Lila medio
            case 12: return '#cc99ff'; // Lila pastel
            default: return '#ffffff'; // Blanco
        }
    }

    const getRatedDay = (ratedate) => {
        if (typeof ratedate !== 'string') {
            return '';
        }

        const isoDate = ratedate.match(/^\d{4}-(\d{2})-(\d{2})/);
        if (isoDate) {
            return `${isoDate[1]}-${isoDate[2]}`;
        }

        const parsedDate = new Date(ratedate);
        if (Number.isNaN(parsedDate.getTime())) {
            return '';
        }
        return `${String(parsedDate.getMonth() + 1).padStart(2, '0')}-${String(parsedDate.getDate()).padStart(2, '0')}`;
    };

    const selectedDayFilms = selectedDay
        ? context.collection.filter((film) => getRatedDay(film.ratedate) === selectedDay.day_month)
        : [];

    return (
        <React.Fragment>
            <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                {months.map((month) => (
                    <div key={month} className={classes.month}>
                        <h3>{month}</h3>
                        <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                            {alldays
                                .filter((day) => day.month === year[month].monthnumber)
                                .map((mday) => (
                                    <div
                                        key={`${mday.month}-${mday.day}`}
                                        className={`${classes.daybox} ${selectedDay?.day_month === `${String(mday.month).padStart(2, '0')}-${String(mday.day).padStart(2, '0')}` ? classes.selectedDay : ''}`}
                                        role="button"
                                        tabIndex={0}
                                        aria-pressed={selectedDay?.day_month === `${String(mday.month).padStart(2, '0')}-${String(mday.day).padStart(2, '0')}`}
                                        onClick={() => setSelectedDay({
                                            day: mday.day,
                                            month: mday.month,
                                            day_month: `${String(mday.month).padStart(2, '0')}-${String(mday.day).padStart(2, '0')}`,
                                        })}
                                        onKeyDown={(event) => {
                                            if (event.key === 'Enter' || event.key === ' ') {
                                                event.preventDefault();
                                                setSelectedDay({
                                                    day: mday.day,
                                                    month: mday.month,
                                                    day_month: `${String(mday.month).padStart(2, '0')}-${String(mday.day).padStart(2, '0')}`,
                                                });
                                            }
                                        }}
                                        style={{
                                            border: '1px solid #000',
                                            width: '15px',
                                            height: '15px',
                                            textAlign: 'center',
                                            lineHeight: '15px',
                                            fontSize: '8px',
                                            cursor:'pointer',
                                            backgroundColor: `${calculateColor(mday.totalFilms)}`
                                        }}
                                    >
                                        {mday.day}
                                        <div className={classes.totalday}>
                                        {mday.totalFilms}
                                        </div>
                                    </div>
                                ))}
                        </div>
                  
                    </div>
                ))}
            </div>
            <section className={classes.dayLists} style={{fontSize:'12px'}}>
                    <div className={classes.dayRankList}>
                 {sortedDays.sort((a,b) => b.totalFilms - a.totalFilms).map((day) => 
                 <button
                    type="button"
                    key={`${day.day}-${day.month}`}
                    className={`${classes.ranker} ${classes.dayRankButton} ${selectedDay?.day === day.day && selectedDay?.month === day.month ? classes.selectedRanker : ''}`}
                    style={{backgroundColor:`${calculateMonthColor(day.month)}`}}
                    onClick={() => setSelectedDay({
                        day: day.day,
                        month: day.month,
                        day_month: `${String(day.month).padStart(2, '0')}-${String(day.day).padStart(2, '0')}`,
                    })}
                 >{day.day}-{namify(day.month)}
                    <span style={{fontSize:'14px', color:'white', textShadow:'1px 1px 3px black'}}> {day.totalFilms}</span>
                    </button>
                    )
                     }
                </div>

                 <div className={classes.dayRankList}>
                     {daysByAvg.map((day) => <button
                        type="button"
                        key={day.id}
                        className={`${classes.ranker} ${classes.dayRankButton} ${selectedDay?.day_month === `${day.id.slice(2)}-${day.id.slice(0, 2)}` ? classes.selectedRanker : ''}`}
                        style={{backgroundColor:`${calculateMonthColor(day.month)}`}}
                        onClick={() => setSelectedDay({
                            day: Number(day.id.slice(0, 2)),
                            month: Number(day.id.slice(2)),
                            day_month: `${day.id.slice(2)}-${day.id.slice(0, 2)}`,
                        })}
                     >
                            {day.id.slice(0,2)}-{namify(+day.id.slice(2))} {day.avrg.toFixed(2)}
                     </button>)}
                </div>
                <aside className={classes.dayPosters}>
                    {selectedDay && (
                        <>
                            <h3>{selectedDay.day}-{namify(selectedDay.month)}</h3>
                            <div className={classes.dayPosterGrid}>
                                {selectedDayFilms.map((film) => (
                                    <button
                                        type="button"
                                        key={film.id}
                                        className={classes.dayPosterButton}
                                        aria-label={`Ver ${film.title}`}
                                        onClick={() => navigate(`/film/${film.id}`)}
                                    >
                                        <img src={`/assets/${film.poster}`} alt={film.title} />
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </aside>
            </section>
   
        </React.Fragment>

    )
}
