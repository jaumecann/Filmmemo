 import React, { useEffect, useState } from "react";
 import { useNavigate } from "react-router-dom";
 import classes from './Stats.module.css'
import { DayStats } from "../Days/Days-stats";
import { Months } from "../Months/Months";
 
 const Stats = () => {
     const navigate = useNavigate();

    const TabsEnum = {
        COUNTRIES: 'countries',
        DAYS: 'days',
        COUNTRIES_AVG: 'countries_avg',
        YEARS: 'years',
        SEENxYEAR: 'seen_x_year',
        MONTHS: 'months'
      };
    
    const [selectedTab, setSelectedTab] = useState(TabsEnum.COUNTRIES)
    const [totalCountries, setTotalCountries] = useState([]);
    const [totalYears, setTotalYears] = useState([]);
    const [totalSeenYears, setTotalSeenYears] = useState([]);
    const [averageFilter, setAverageFilter] = useState(1);
    const [selectedFilmYear, setSelectedFilmYear] = useState(null);
    const [allYearFilms, setAllYearFilms] = useState([]);
    const [isLoadingYearFilms, setIsLoadingYearFilms] = useState(false);
    const [yearFilmsError, setYearFilmsError] = useState('');


    useEffect(()=>{( async() => {
        try{
            const totalCountries = await fetch(`http://localhost:5000/api/films/getCountryCount`);
            const records = await totalCountries.json();
            setTotalCountries(records)
        } catch(err){
            alert(err)
        }
    })();
    },[])

    useEffect(() => {
        if (selectedFilmYear === null) {
            return undefined;
        }

        const abortController = new AbortController();
        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                setSelectedFilmYear(null);
            }
        };
        window.addEventListener('keydown', handleEscape);

        const fetchYearFilms = async () => {
            setIsLoadingYearFilms(true);
            setAllYearFilms([]);
            setYearFilmsError('');

            try {
                const response = await fetch(
                    `http://localhost:5000/api/films/getTops?country=null&director=null&year=${encodeURIComponent(selectedFilmYear)}`,
                    { signal: abortController.signal }
                );
                if (!response.ok) {
                    throw new Error(`No se pudieron cargar las películas (${response.status}).`);
                }

                const films = await response.json();
                if (!Array.isArray(films)) {
                    throw new Error('La respuesta de películas tiene un formato inesperado.');
                }

                setAllYearFilms(films.sort((a, b) => {
                    const ratingA = a.rating !== null && a.rating !== undefined && Number.isFinite(Number(a.rating))
                        ? Number(a.rating)
                        : -Infinity;
                    const ratingB = b.rating !== null && b.rating !== undefined && Number.isFinite(Number(b.rating))
                        ? Number(b.rating)
                        : -Infinity;
                    return ratingB - ratingA;
                }));
            } catch (error) {
                if (error.name !== 'AbortError') {
                    setYearFilmsError(error.message || 'No se pudieron cargar las películas.');
                }
            } finally {
                if (!abortController.signal.aborted) {
                    setIsLoadingYearFilms(false);
                }
            }
        };

        fetchYearFilms();
        return () => {
            abortController.abort();
            window.removeEventListener('keydown', handleEscape);
        };
    }, [selectedFilmYear]);

    const topYearFilms = allYearFilms
        .filter((film) => film.rating !== null && film.rating !== undefined && Number.isFinite(Number(film.rating)))
        .slice(0, 10);
    const remainingYearFilms = allYearFilms.filter((film) =>
        film.rating !== null
        && film.rating !== undefined
        && Number.isFinite(Number(film.rating))
        && !topYearFilms.some((topFilm) => topFilm.id === film.id)
    );

    const openFilm = (filmId) => {
        setSelectedFilmYear(null);
        navigate(`/film/${filmId}`);
    };

    const getYearsData = ()=>{( async() => {
        try{
            const totalYears = await fetch('http://localhost:5000/api/days/yearsdata');
            const records = await totalYears.json();
            setTotalYears(records)
        } catch(err){
            alert(err)
        }
    })();
    }

    const getSeenYear = ()=>{( async() => {
        try{
            const totalSeenYears = await fetch('http://localhost:5000/api/days/seenxyear');
            const records = await totalSeenYears.json();
            setTotalSeenYears(records.filter(rec => rec.year !== 2004))
        } catch(err){
            alert(err)
        }
    })();
    }

    const countryRank = totalCountries.map( (entry, i )=> 
        <div key={entry.country} className={classes.country_row}>
            <div className={classes.no_bar_side}>
            <span className={classes.indexC}>{i+1} </span>
            <span className={classes.country_name}>{entry.name} </span>
            <span><img alt='flag' src={`/flags/${entry.country.trim()}.png`}></img></span>
            <span className={classes.count}> {entry.record_count} </span>
            </div>     
            <div 
                style={{
                    width: `${entry.record_count/2}px`,
                    backgroundColor: '#f7c43b',
                    border: 'solid 1px rgba(0,0,0,.2)',
                    height: '10px',
                    margin: '0 2px'
                }}
            ></div>
            <span>{entry.percentage}%</span>
        </div>
    )
//fa copia de totalcountries
    const countryAvg = [...totalCountries].filter((a) => a.record_count >= averageFilter).sort((a,b) => b.average - a.average).map((entry, i) => 
        <div key={entry.country} className={classes.country_row}>
            <span className={classes.indexC}>{i+1} </span>
            <div className={classes.no_bar_side}>
            <span className={classes.country_name}>{entry.name} </span>
            <span><img alt='flag' src={`/flags/${entry.country.trim()}.png`}></img></span>
            <span className={classes.count}> {entry.record_count} </span>
            </div>     
            <div 
                style={{
                    width: `${entry.average*100}px`,
                    backgroundColor: entry.record_count >= 10 ? '#ff8e3e' : '#f7c43b',
                    border: 'solid 1px rgba(0,0,0,.2)',
                    height: '10px',
                    margin: '0 2px'
                }}
            ></div>
            <span>{entry.average.toFixed(2)}</span>
        </div>
    )

    const years = totalYears.map(year => 
        <button
            type="button"
            key={year.yearFilm}
            className={`${classes.country_row} ${classes.year_row}`}
            onClick={() => setSelectedFilmYear(year.yearFilm)}
        >
            <span>{year.yearFilm}</span>
            <div 
                style={{
                    width: `${year.record_count*5}px`,
                    backgroundColor: '#7bcdb5',
                    border: 'solid 1px rgba(0,0,0,.2)',
                    height: '10px',
                    margin: '0 2px'
                }}
            ></div>
            <span>{year.record_count}</span>
        </button>
        )

    
        const seen = totalSeenYears.map(year => 
            <div key={year.year} className={classes.country_row}> 
                <span>{year.year}</span>
                <div 
                    style={{
                        width: `${year.total*2}px`,
                        backgroundColor: '#dfb8de',
                        border: 'solid 1px rgba(0,0,0,.2)',
                        height: '10px',
                        margin: '0 2px'
                    }}
                ></div>
                <span>{year.total}</span>
            </div>
            )

    const handleMin = (e) => {
        if(e.key === 'Enter'){
            setAverageFilter(e.target.value)
        }
    }

    return(
        <React.Fragment>
            <div className={classes.total_country}>
                <div className={classes.tabs}>
                    <div onClick={() => setSelectedTab(TabsEnum.COUNTRIES)}>Countries totals</div>
                    <div onClick={() => setSelectedTab(TabsEnum.COUNTRIES_AVG)}>Countries average</div>
                    <div onClick={() => setSelectedTab(TabsEnum.DAYS)}>Days</div> 
                    <div onClick={() => setSelectedTab(TabsEnum.MONTHS)}>Months</div> 
                    <div onClick={() => {setSelectedTab(TabsEnum.YEARS); getYearsData()}}>Years</div> 
                    <div onClick={() => {setSelectedTab(TabsEnum.SEENxYEAR); getSeenYear()}}>Seen x Year</div> 
                </div>
                {selectedTab === TabsEnum.COUNTRIES && <section>
                    {countryRank}   
                </section>}
                {selectedTab === TabsEnum.COUNTRIES_AVG && <section>
                    <div className={classes.minavg}><label>Mínim de films</label>
                    <input type="number" defaultValue={averageFilter} onKeyDown={handleMin}></input>
                    </div>                    
                    {countryAvg}   
                </section>}
                {selectedTab === TabsEnum.DAYS && <section>
                    <DayStats></DayStats>
                </section>}
                {selectedTab === TabsEnum.MONTHS && <section>
                    <Months></Months>
                </section>}
                {selectedTab === TabsEnum.YEARS && <section>
                    {years}
                </section>}
                {selectedTab === TabsEnum.SEENxYEAR && <section>
                    {seen}
                </section>}
                
            </div>
            {selectedFilmYear !== null && (
                <div className={classes.year_modal_backdrop} onClick={() => setSelectedFilmYear(null)}>
                    <section
                        className={classes.year_modal}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="year-modal-title"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <button
                            type="button"
                            className={classes.year_modal_close}
                            aria-label="Cerrar"
                            onClick={() => setSelectedFilmYear(null)}
                        >
                            ×
                        </button>
                        <h2 id="year-modal-title">{selectedFilmYear}</h2>
                        <h3 className={classes.year_section_title}>Top 10</h3>
                        {isLoadingYearFilms && <p>Cargando películas...</p>}
                        {yearFilmsError && <p role="alert">{yearFilmsError}</p>}
                        {!isLoadingYearFilms && !yearFilmsError && topYearFilms.length === 0 && (
                            <p>No hay películas valoradas para este año.</p>
                        )}
                        <div className={classes.year_films}>
                            {topYearFilms.map((film) => {
                                const countryCode = typeof film.country === 'string' ? film.country.trim() : '';
                                return (
                                    <button
                                        type="button"
                                        key={film.id}
                                        className={classes.year_film_card}
                                        aria-label={`Ver ${film.title}`}
                                        onClick={() => openFilm(film.id)}
                                    >
                                        <img
                                            className={classes.year_film_poster}
                                            alt={`Cartel de ${film.title}`}
                                            src={`/assets/${film.poster}`}
                                        />
                                        <div className={classes.year_film_meta}>
                                            <span className={classes.year_film_rating}>{film.rating}</span>
                                            {countryCode && (
                                                <img
                                                    className={classes.year_film_flag}
                                                    alt={`Bandera de ${countryCode}`}
                                                    src={`/flags/${countryCode}.png`}
                                                />
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                        {!isLoadingYearFilms && !yearFilmsError && remainingYearFilms.length > 0 && (
                            <section className={classes.year_all_films}>
                                <h3 className={classes.year_section_title}>Resto de películas</h3>
                                <div className={classes.year_film_list}>
                                    {remainingYearFilms.map((film) => {
                                        const countryCode = typeof film.country === 'string' ? film.country.trim() : '';
                                        return (
                                            <button
                                                type="button"
                                                key={film.id}
                                                className={classes.year_film_list_item}
                                                onClick={() => openFilm(film.id)}
                                            >
                                                {countryCode ? (
                                                    <img
                                                        className={classes.year_film_flag}
                                                        alt={`Bandera de ${countryCode}`}
                                                        src={`/flags/${countryCode}.png`}
                                                    />
                                                ) : <span className={classes.year_film_flag_placeholder} />}
                                                <span className={classes.year_film_title}>{film.title}</span>
                                                <span className={classes.year_film_rating}>{film.rating ?? '—'}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </section>
                        )}
                    </section>
                </div>
            )}
        </React.Fragment>
    )

}


export default Stats