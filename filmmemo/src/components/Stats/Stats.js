 import React, { useEffect, useRef, useState } from "react";
 import { createPortal } from "react-dom";
 import { useNavigate } from "react-router-dom";
 import classes from './Stats.module.css'
import { DayStats } from "../Days/Days-stats";
import { Months } from "../Months/Months";
 
const getRatedYear = (film) => (
    typeof film.ratedate === 'string' ? film.ratedate.match(/^(\d{4})/)?.[1] : null
);

const getValidRating = (film) => {
    if (film.rating === null || film.rating === undefined || film.rating === '') {
        return null;
    }

    const rating = Number(film.rating);
    return Number.isFinite(rating) && rating >= 0 && rating <= 10 ? rating : null;
};

export const buildCountryEvolutionYears = (films) => {
    const years = films.reduce((validYears, film) => {
        const year = getRatedYear(film);
        if (year && getValidRating(film) !== null) {
            validYears.push(Number(year));
        }
        return validYears;
    }, []);

    if (years.length === 0) {
        return [];
    }

    const firstYear = Math.min(...years);
    const lastYear = Math.max(...years);
    return Array.from({ length: lastYear - firstYear + 1 }, (_, index) => String(firstYear + index));
};

export const buildCountryEvolution = (films, countries, minimumVotes = 20) => {
    const countryNames = new Map(
        countries.map((country) => [country.country.trim(), country.name])
    );
    const countryYears = new Map();

    films.forEach((film) => {
        const country = typeof film.country === 'string' ? film.country.trim() : '';
        const year = getRatedYear(film);
        const rating = getValidRating(film);
        if (!country || !year || rating === null) {
            return;
        }

        if (!countryYears.has(country)) {
            countryYears.set(country, new Map());
        }
        const years = countryYears.get(country);
        const yearlyBest = years.get(year) || { voteCount: 0, rating: null, bestFilms: [] };
        yearlyBest.voteCount += 1;
        const ratedFilm = {
            id: film.id,
            title: film.title,
            rating,
            poster: film.poster
        };
        if (yearlyBest.rating === null || rating > yearlyBest.rating) {
            yearlyBest.rating = rating;
            yearlyBest.bestFilms = [ratedFilm];
        } else if (rating === yearlyBest.rating) {
            yearlyBest.bestFilms.push(ratedFilm);
        }
        years.set(year, yearlyBest);
    });

    return Array.from(countryYears, ([country, years]) => {
        return {
            country,
            name: countryNames.get(country) || country,
            voteCount: Array.from(years.values())
                .reduce((total, yearlyBest) => total + yearlyBest.voteCount, 0),
            bestFilmsByYear: Object.fromEntries(
                Array.from(years, ([year, yearlyBest]) => [year, yearlyBest.bestFilms])
            )
        };
    })
        .filter((country) => country.voteCount > minimumVotes)
        .sort((countryA, countryB) => countryB.voteCount - countryA.voteCount);
};

 const Stats = () => {
     const navigate = useNavigate();

    const TabsEnum = {
        COUNTRIES: 'countries',
        COUNTRIES_EVOLUTION: 'countries_evolution',
        DAYS: 'days',
        COUNTRIES_AVG: 'countries_avg',
        YEARS: 'years',
        SEENxYEAR: 'seen_x_year',
        MONTHS: 'months'
      };
    
    const [selectedTab, setSelectedTab] = useState(TabsEnum.COUNTRIES)
    const [totalCountries, setTotalCountries] = useState([]);
    const [countryEvolution, setCountryEvolution] = useState([]);
    const [countryEvolutionYears, setCountryEvolutionYears] = useState([]);
    const [countryTieTooltip, setCountryTieTooltip] = useState(null);
    const [countryTotalsByYear, setCountryTotalsByYear] = useState({});
    const [selectedCountryYear, setSelectedCountryYear] = useState('totals');
    const [totalYears, setTotalYears] = useState([]);
    const [totalSeenYears, setTotalSeenYears] = useState([]);
    const [averageFilter, setAverageFilter] = useState(1);
    const [selectedFilmYear, setSelectedFilmYear] = useState(null);
    const [allYearFilms, setAllYearFilms] = useState([]);
    const [isLoadingYearFilms, setIsLoadingYearFilms] = useState(false);
    const [yearFilmsError, setYearFilmsError] = useState('');
    const countryTooltipHideTimer = useRef(null);
    const countryTooltipRef = useRef(null);

    const clearCountryTooltipHideTimer = () => {
        if (countryTooltipHideTimer.current !== null) {
            window.clearTimeout(countryTooltipHideTimer.current);
            countryTooltipHideTimer.current = null;
        }
    };

    const scheduleCountryTooltipHide = () => {
        clearCountryTooltipHideTimer();
        countryTooltipHideTimer.current = window.setTimeout(() => {
            setCountryTieTooltip(null);
            countryTooltipHideTimer.current = null;
        }, 180);
    };

    useEffect(() => () => {
        if (countryTooltipHideTimer.current !== null) {
            window.clearTimeout(countryTooltipHideTimer.current);
        }
    }, []);


    useEffect(()=>{( async() => {
        try{
            const [countriesResponse, filmsResponse] = await Promise.all([
                fetch('http://localhost:5000/api/films/getCountryCount'),
                fetch('http://localhost:5000/api/films/getAll')
            ]);
            if (!countriesResponse.ok || !filmsResponse.ok) {
                throw new Error('No se pudieron cargar los totales por país.');
            }

            const [countries, films] = await Promise.all([
                countriesResponse.json(),
                filmsResponse.json()
            ]);
            if (!Array.isArray(countries) || !Array.isArray(films)) {
                throw new Error('Los datos de países o películas tienen un formato inesperado.');
            }
            setTotalCountries(countries);
            setCountryEvolution(buildCountryEvolution(films, countries));
            setCountryEvolutionYears(buildCountryEvolutionYears(films));

            const yearlyCountryCounts = {};
            films.forEach((film) => {
                const ratedYear = typeof film.ratedate === 'string'
                    ? film.ratedate.match(/^(\d{4})/)?.[1]
                    : null;
                const country = typeof film.country === 'string' ? film.country.trim() : '';
                if (!ratedYear || !country) {
                    return;
                }

                yearlyCountryCounts[ratedYear] = yearlyCountryCounts[ratedYear] || {};
                yearlyCountryCounts[ratedYear][country] = (yearlyCountryCounts[ratedYear][country] || 0) + 1;
            });
            setCountryTotalsByYear(yearlyCountryCounts);
        } catch(err){
            alert(err.message || err)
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
        setCountryTieTooltip(null);
        clearCountryTooltipHideTimer();
        navigate(`/film/${filmId}`);
    };

    const showCountryTieTooltip = (event, films) => {
        clearCountryTooltipHideTimer();
        if (films.length < 2 || films[0].rating <= 5) {
            return;
        }

        const bounds = event.currentTarget.getBoundingClientRect();
        const tooltipWidth = Math.min(280, Math.max(0, window.innerWidth - 16));
        const tiedFilms = films.slice(1).filter((film) => film.poster);
        const columns = Math.max(1, Math.floor((tooltipWidth - 10) / 50));
        const tooltipHeight = 36 + Math.ceil(tiedFilms.length / columns) * 72;
        setCountryTieTooltip({
            films: tiedFilms,
            rating: films[0].rating,
            left: Math.max(8, Math.min(bounds.left, window.innerWidth - tooltipWidth - 8)),
            top: bounds.bottom + tooltipHeight + 8 <= window.innerHeight
                ? bounds.bottom + 4
                : Math.max(8, bounds.top - tooltipHeight - 4)
        });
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

    const countryYears = Object.keys(countryTotalsByYear).sort((a, b) => Number(b) - Number(a));
    const annualCountryCounts = countryTotalsByYear[selectedCountryYear] || {};
    const annualCountryTotal = Object.values(annualCountryCounts)
        .reduce((sum, count) => sum + count, 0);
    const selectedCountryTotals = selectedCountryYear === 'totals'
        ? totalCountries
        : Object.entries(annualCountryCounts)
            .map(([country, record_count]) => {
                const countryData = totalCountries.find((entry) => entry.country.trim() === country);
                return {
                    country,
                    name: countryData?.name || country,
                    record_count,
                    percentage: annualCountryTotal
                        ? Number((record_count * 100 / annualCountryTotal).toFixed(2))
                        : 0
                };
            })
            .sort((a, b) => b.record_count - a.record_count);

    const countryRank = selectedCountryTotals.map((entry, i) =>
        <div key={entry.country} className={classes.country_row}>
            <div className={classes.no_bar_side}>
            <span className={classes.indexC}>{i+1} </span>
            <span className={classes.country_name}>{entry.name} </span>
            <span><img alt='flag' src={`/flags/${entry.country.trim()}.png`}></img></span>
            <span className={classes.count}> {entry.record_count} </span>
            </div>     
            <div 
                style={{
                    width: `${selectedCountryYear === 'totals' ? entry.record_count / 2 : entry.percentage * 10}px`,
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
                    <div onClick={() => setSelectedTab(TabsEnum.COUNTRIES_EVOLUTION)}>Countries evolution</div>
                    <div onClick={() => setSelectedTab(TabsEnum.DAYS)}>Days</div> 
                    <div onClick={() => setSelectedTab(TabsEnum.MONTHS)}>Months</div> 
                    <div onClick={() => {setSelectedTab(TabsEnum.YEARS); getYearsData()}}>Years</div> 
                    <div onClick={() => {setSelectedTab(TabsEnum.SEENxYEAR); getSeenYear()}}>Seen x Year</div> 
                </div>
                {selectedTab === TabsEnum.COUNTRIES && <section>
                    <div className={classes.countryYearButtons} aria-label="Filtrar totales por año de valoración">
                        <button
                            type="button"
                            className={`${classes.countryYearButton} ${selectedCountryYear === 'totals' ? classes.countryYearButtonActive : ''}`}
                            aria-pressed={selectedCountryYear === 'totals'}
                            onClick={() => setSelectedCountryYear('totals')}
                        >
                            Totals
                        </button>
                        {countryYears.map((year) => (
                            <button
                                type="button"
                                key={year}
                                className={`${classes.countryYearButton} ${selectedCountryYear === year ? classes.countryYearButtonActive : ''}`}
                                aria-pressed={selectedCountryYear === year}
                                onClick={() => setSelectedCountryYear(year)}
                            >
                                {year}
                            </button>
                        ))}
                    </div>
                    {countryRank}
                </section>}
                {selectedTab === TabsEnum.COUNTRIES_AVG && <section>
                    <div className={classes.minavg}><label>Mínim de films</label>
                    <input type="number" defaultValue={averageFilter} onKeyDown={handleMin}></input>
                    </div>                    
                    {countryAvg}   
                </section>}
                {selectedTab === TabsEnum.COUNTRIES_EVOLUTION && <section className={classes.countryEvolution}>
                    <p className={classes.countryEvolutionNote}>
                        Mejor película de cada año según la nota. Solo países con más de 20 votos.
                    </p>
                    {countryEvolution.length === 0 && <p>No hay países con suficientes votos.</p>}
                    {countryEvolutionYears.length > 0 && countryEvolution.length > 0 && (
                        <div className={classes.countryEvolutionScroller}>
                            <div className={classes.countryEvolutionGrid} role="table" aria-label="Mejor película puntuada por país y año">
                                <div
                                    className={classes.countryEvolutionHeader}
                                    style={{ gridTemplateColumns: `190px repeat(${countryEvolutionYears.length}, 56px)` }}
                                    role="row"
                                >
                                    <span className={classes.countryEvolutionCountryHeader} role="columnheader">País</span>
                                    {countryEvolutionYears.map((year) => (
                                        <span className={classes.countryEvolutionYear} key={year} role="columnheader">{year}</span>
                                    ))}
                                </div>
                                {countryEvolution.map((country) => (
                                    <div
                                        className={classes.countryEvolutionRow}
                                        key={country.country}
                                        style={{ gridTemplateColumns: `190px repeat(${countryEvolutionYears.length}, 56px)` }}
                                        role="row"
                                    >
                                        <div className={classes.countryEvolutionCountry} role="rowheader">
                                            <img src={`/flags/${country.country}.png`} alt="" />
                                            <span>{country.name}</span>
                                            <small>{country.voteCount} votos</small>
                                        </div>
                                        {countryEvolutionYears.map((year) => {
                                            const bestFilms = country.bestFilmsByYear[year] || [];
                                            const film = bestFilms[0];
                                            const hasHigherRatedTies = film && film.rating > 5 && bestFilms.length > 1;
                                            return (
                                                <div
                                                    className={classes.countryEvolutionCell}
                                                    key={year}
                                                    role="cell"
                                                    aria-label={film ? `${film.title}, ${film.rating}` : `Sin votos en ${year}`}
                                                >
                                                    {film && film.poster ? (
                                                        <button
                                                            type="button"
                                                            className={`${classes.countryEvolutionPosterButton} ${film.rating === 4 ? classes.countryEvolutionLowRated : ''}`}
                                                            aria-label={`${film.title}, nota ${film.rating}${hasHigherRatedTies ? `. Hay ${bestFilms.length - 1} películas más con la misma nota` : ''}`}
                                                            onClick={() => openFilm(film.id)}
                                                            onMouseEnter={hasHigherRatedTies ? (event) => showCountryTieTooltip(event, bestFilms) : undefined}
                                                            onMouseLeave={hasHigherRatedTies ? scheduleCountryTooltipHide : undefined}
                                                            onFocus={hasHigherRatedTies ? (event) => showCountryTieTooltip(event, bestFilms) : undefined}
                                                            onBlur={hasHigherRatedTies ? (event) => {
                                                                if (!countryTooltipRef.current?.contains(event.relatedTarget)) {
                                                                    scheduleCountryTooltipHide();
                                                                }
                                                            } : undefined}
                                                        >
                                                            <img
                                                                className={classes.countryEvolutionPoster}
                                                                src={`/assets/${film.poster}`}
                                                                alt={`${film.title} (${year}), nota ${film.rating}`}
                                                            />
                                                            <span className={classes.countryEvolutionMainTitle}>
                                                                {film.title}
                                                            </span>
                                                            {hasHigherRatedTies && (
                                                                <span className={classes.countryEvolutionTieBadge} aria-hidden="true">
                                                                    +{bestFilms.length - 1}
                                                                </span>
                                                            )}
                                                        </button>
                                                    ) : (
                                                        <span className={classes.countryEvolutionEmpty} aria-hidden="true" />
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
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
            {countryTieTooltip && countryTieTooltip.films.length > 0 && createPortal(
                <div
                    className={classes.countryEvolutionTooltip}
                    style={{ left: countryTieTooltip.left, top: countryTieTooltip.top }}
                    role="group"
                    aria-label={`Otras películas con nota ${countryTieTooltip.rating}`}
                    ref={countryTooltipRef}
                    onMouseEnter={clearCountryTooltipHideTimer}
                    onMouseLeave={scheduleCountryTooltipHide}
                >
                    <strong>Otras películas con nota {countryTieTooltip.rating}</strong>
                    <div className={classes.countryEvolutionTooltipFilms}>
                        {countryTieTooltip.films.map((film, index) => (
                            <button
                                type="button"
                                key={film.id || `${film.title}-${index}`}
                                className={classes.countryEvolutionTooltipFilm}
                                aria-label={`Ver ${film.title}`}
                                onClick={() => openFilm(film.id)}
                            >
                                <img src={`/assets/${film.poster}`} alt={film.title} />
                                <span>{film.title}</span>
                            </button>
                        ))}
                    </div>
                </div>,
                document.body
            )}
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