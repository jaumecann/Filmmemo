import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Autocomplete, TextField } from '@mui/material';
import classes from './DirectorRecovery.module.css';

const DirectorRecovery = () => {
    const [directors, setDirectors] = useState([]);
    const [countries, setCountries] = useState([]);
    const [selectedCountry, setSelectedCountry] = useState(null);
    const [countryError, setCountryError] = useState('');
    const [minimumAverage, setMinimumAverage] = useState('4.5');
    const [minimumFilms, setMinimumFilms] = useState('2');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const navigate = useNavigate();

    const fetchDirectors = useCallback(async (average, films, country, signal) => {
        setIsLoading(true);
        setError('');

        try {
            const params = new URLSearchParams({
                min: films,
                minAverage: average,
                order: 'oldest',
            });
            if (country) {
                params.set('country', country);
            }
            const response = await fetch(
                `http://localhost:5000/api/directors/best?${params.toString()}`,
                { signal }
            );

            if (!response.ok) {
                throw new Error('No se pudieron cargar los directores.');
            }

            const directorData = await response.json();
            if (!Array.isArray(directorData)) {
                throw new Error('La respuesta de directores no tiene el formato esperado.');
            }

            setDirectors(directorData.slice(0, 20));
        } catch (fetchError) {
            if (fetchError.name !== 'AbortError') {
                setError(fetchError.message || 'No se pudieron cargar los directores.');
            }
        } finally {
            if (!signal?.aborted) {
                setIsLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        const abortController = new AbortController();
        fetchDirectors('4.5', '2', '', abortController.signal);
        return () => abortController.abort();
    }, [fetchDirectors]);

    useEffect(() => {
        const abortController = new AbortController();
        const fetchCountries = async () => {
            try {
                const response = await fetch('http://localhost:5000/api/films/countries', {
                    signal: abortController.signal,
                });
                if (!response.ok) {
                    throw new Error('No se pudieron cargar los países.');
                }

                const countryData = await response.json();
                if (!Array.isArray(countryData)) {
                    throw new Error('La respuesta de países no tiene el formato esperado.');
                }
                setCountries(countryData);
            } catch (fetchError) {
                if (fetchError.name !== 'AbortError') {
                    setCountryError(fetchError.message || 'No se pudieron cargar los países.');
                }
            }
        };

        fetchCountries();
        return () => abortController.abort();
    }, []);

    const recalculate = (event) => {
        event.preventDefault();
        const average = Number(minimumAverage);
        const films = Number(minimumFilms);

        if (!Number.isFinite(average) || average < 0 || average > 10
            || !Number.isInteger(films) || films < 1) {
            setError('Introduce una nota mínima válida y un mínimo de películas entero mayor que cero.');
            return;
        }

        fetchDirectors(String(average), String(films), selectedCountry?.countryid || '');
    };

    const getTimeSinceLastVote = (lastVote) => {
        const voteDate = new Date(lastVote);
        if (Number.isNaN(voteDate.getTime())) {
            return '—';
        }

        const daysSinceVote = Math.max(0, Math.floor((Date.now() - voteDate.getTime()) / 86400000));
        const years = Math.floor(daysSinceVote / 365);
        const days = daysSinceVote % 365;
        return `${years}A ${days}D`;
    };

    return (
        <section className={classes.section}>
            <h2 className={classes.heading}>Director recovery service</h2>
            <form className={classes.filters} onSubmit={recalculate}>
                <label>
                    Nota media mínima
                    <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.01"
                        value={minimumAverage}
                        onChange={(event) => setMinimumAverage(event.target.value)}
                    />
                </label>
                <label>
                    Mínimo de películas
                    <input
                        type="number"
                        min="1"
                        step="1"
                        value={minimumFilms}
                        onChange={(event) => setMinimumFilms(event.target.value)}
                    />
                </label>
                <Autocomplete
                    className={classes.countryFilter}
                    options={countries}
                    value={selectedCountry}
                    getOptionLabel={(country) => country.name || ''}
                    isOptionEqualToValue={(option, value) => option.countryid === value.countryid}
                    onChange={(event, country) => setSelectedCountry(country)}
                    renderInput={(params) => <TextField {...params} label="País" size="small" />}
                    renderOption={(props, country) => (
                        <li
                            {...props}
                            key={country.countryid}
                            className={`${props.className || ''} ${classes.countryOption}`}
                        >
                            <img src={`/flags/${country.countryid.trim()}.png`} alt="" aria-hidden="true" />
                            <span>{country.name}</span>
                        </li>
                    )}
                />
                <button
                    type="submit"
                    className={classes.recalculateButton}
                    disabled={isLoading}
                >
                    Recalcular
                </button>
            </form>
            {countryError && <p className={classes.message} role="alert">{countryError}</p>}
            {isLoading && <p className={classes.message}>Cargando directores...</p>}
            {error && <p className={classes.message} role="alert">{error}</p>}
            {!isLoading && !error && directors.length === 0 && (
                <p className={classes.message}>No se encontraron directores con esos criterios.</p>
            )}
            {!error && directors.length > 0 && (
                <ol className={classes.directorList}>
                    {directors.map((director) => {
                        const countryCode = typeof director.directorcountry === 'string'
                            ? director.directorcountry.trim()
                            : '';

                        return (
                            <li className={classes.director} key={director.directorid}>
                                <button
                                    type="button"
                                    className={classes.name}
                                    onClick={() => navigate('/history', {
                                        state: {
                                            id: director.directorid,
                                            name: director.directorname,
                                        },
                                    })}
                                >
                                    {director.directorname}
                                </button>
                                <span className={classes.details}>
                                    {countryCode && (
                                        <img
                                            src={`/flags/${countryCode}.png`}
                                            alt={`Bandera de ${countryCode}`}
                                        />
                                    )}
                                    <span className={classes.average}>{Number(director.avrg).toFixed(2)}</span>
                                    <span className={classes.lastVote}>{getTimeSinceLastVote(director.lastVote)}</span>
                                </span>
                            </li>
                        );
                    })}
                </ol>
            )}
        </section>
    );
};

export default DirectorRecovery;
