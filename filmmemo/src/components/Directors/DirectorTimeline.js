import React from 'react';
import { useNavigate } from 'react-router-dom';
import classes from './DirectorTimeline.module.css';

const hasFilmRating = (rating) => (
    rating !== null
    && rating !== undefined
    && String(rating).trim() !== ''
    && Number.isFinite(Number(rating))
);

const getRatingColor = (rating) => {
    const colorsByRating = {
        1: '#b71c1c',
        2: '#d32f2f',
        3: '#ef6c6c',
        4: '#f5a0a0',
        5: '#f2d600',
        6: '#9ddd9d',
        7: '#65c878',
        8: '#35ad55',
        9: '#159447',
        10: '#087f23'
    };
    const normalizedRating = Math.max(1, Math.min(10, Math.round(Number(rating))));
    return colorsByRating[normalizedRating];
};

const DirectorTimeline = ({ films, directorName }) => {
    const navigate = useNavigate();
    const timelineFilms = films
        .filter((film) => (
            film.yearFilm !== null
            && film.yearFilm !== undefined
            && String(film.yearFilm).trim() !== ''
            && Number.isFinite(Number(film.yearFilm))
        ))
        .sort((a, b) => Number(a.yearFilm) - Number(b.yearFilm));

    if (timelineFilms.length === 0) {
        return <div>No hay películas con año disponible para mostrar.</div>;
    }

    const firstYear = Number(timelineFilms[0].yearFilm);
    const lastYear = Number(timelineFilms[timelineFilms.length - 1].yearFilm);
    const startYear = firstYear - 5;
    const endYear = lastYear + 5;
    const yearCount = endYear - startYear + 1;
    const yearWidth = 34;
    const leftPadding = 36;
    const chartWidth = Math.max(900, yearCount * yearWidth + leftPadding + 24);
    const chartHeight = 300;
    const axisY = 250;
    const ratingY = (rating) => axisY - ((Number(rating) - 1) / 9) * 170;
    const years = Array.from({length: yearCount}, (_, index) => startYear + index);
    const ticks = years.filter((year) => year % 5 === 0 || year === startYear || year === endYear);

    return (
        <section className={classes.timelineSection} aria-label={`Línea temporal de ${directorName}`}>
            <h3 className={classes.timelineTitle}>Línea temporal · {firstYear}–{lastYear}</h3>
            <div className={classes.timelineScroller}>
                <div className={classes.timelineChart} style={{width: `${chartWidth}px`, height: `${chartHeight}px`}}>
                    <span className={classes.ratingAxisTitle}>Nota</span>
                    {[1, 5, 10].map((rating) => {
                        const y = ratingY(rating);
                        return (
                            <React.Fragment key={rating}>
                                <span className={classes.ratingLabel} style={{top: `${y - 7}px`}}>{rating}</span>
                                <span className={classes.ratingGridline} style={{left: `${leftPadding}px`, width: `${chartWidth - leftPadding - 12}px`, top: `${y}px`}} />
                            </React.Fragment>
                        );
                    })}
                    <span className={classes.timelineAxis} style={{left: `${leftPadding}px`, width: `${chartWidth - leftPadding - 12}px`, top: `${axisY}px`}} />
                    {ticks.map((year) => (
                        <span
                            key={year}
                            className={classes.yearTick}
                            style={{left: `${leftPadding + (year - startYear) * yearWidth}px`, top: `${axisY + 8}px`}}
                        >
                            {year}
                        </span>
                    ))}
                    {timelineFilms.map((film) => {
                        const year = Number(film.yearFilm);
                        const sameYearFilms = timelineFilms.filter((otherFilm) => Number(otherFilm.yearFilm) === year);
                        const positionInYear = sameYearFilms.findIndex((otherFilm) => otherFilm.id === film.id);
                        const x = leftPadding + (year - startYear) * yearWidth
                            + (positionInYear - (sameYearFilms.length - 1) / 2) * 15;
                        const hasRating = hasFilmRating(film.rating);
                        const y = hasRating ? ratingY(Number(film.rating)) : axisY - 5;

                        return (
                            <React.Fragment key={film.id}>
                                <button
                                    type="button"
                                    className={`${classes.timelinePoster} ${!hasRating ? classes.unratedPoster : ''}`}
                                    style={{left: `${x - 14}px`, top: `${Math.max(4, y - 50)}px`}}
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        navigate(`/film/${film.id}`);
                                    }}
                                    title={`${film.title} (${year})${hasRating ? ` · Nota ${film.rating}` : ' · Sin nota'}`}
                                    aria-label={`${film.title}, ${year}${hasRating ? `, nota ${film.rating}` : ', sin nota'}`}
                                >
                                    <img src={`/assets/${film.poster}`} alt="" />
                                </button>
                                <span
                                    className={`${classes.timelinePoint} ${!hasRating ? classes.unratedPoint : ''}`}
                                    style={{
                                        left: `${x - 4}px`,
                                        top: `${y - 4}px`,
                                        ...(hasRating ? {backgroundColor: getRatingColor(film.rating)} : {})
                                    }}
                                    title={`${film.title}: ${hasRating ? film.rating : 'sin nota'}`}
                                />
                            </React.Fragment>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default DirectorTimeline;
