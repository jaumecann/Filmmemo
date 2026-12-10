import React from "react";
import { useNavigate } from 'react-router-dom';
import classes from './Directors.module.css';
import { useState,useEffect } from "react";
import { Pagination } from "@mui/material";
import  Autocomplete  from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import DirectorTimeline from './DirectorTimeline';

const Directors = () => {

    const [bestDirectors, setBestDirector] = useState([]);
    const [minimum, setMinimum] = useState(1);
    const [totalPages, setTotalPages] = React.useState(0);
    const [page, setPage] = React.useState(1);
    const itemsPerPage = 30;
    const [selectedDirectors, setSelectedDirectors] = useState([]);
    const [countryList, setCountryList] = useState([]);
    const [selectedCountry, setSelectedCountry] = useState('');
    const [directorFilms, setDirectorFilms] = useState([]);
    const [filmsLoading, setFilmsLoading] = useState(true);
    const [filmsError, setFilmsError] = useState('');
    const navigate = useNavigate();

    const handleBestDirectorSearch = async () => {
        try{
           const directors = await fetch(`http://localhost:5000/api/directors/best?min=${minimum}&country=${selectedCountry}`)
           const data = await directors.json();
           setBestDirector(data)
        } catch{

        }
    }

    const handleMinimumChange = (event) => {
        let min = event.target.value
        if (Number(min)){
            setMinimum(min)
        } else if (min && !Number(min)) {
            alert('el mínim ha de ser un número, tanoca')
            setMinimum(1)
        } else {
            setMinimum(1)
        }
        
    }

    const handleChange = (event, value) => {
        setPage(value);
    };

    const handleCountryPick = (event, value) => {
        value === null ?
        setSelectedCountry('') :
        setSelectedCountry(value.countryid)
      }

    const showFilms = (director) => {
        setSelectedDirectors((previous) => {
        if(previous.includes(director)){
            return previous.filter(id => id !== director)
        } else {
            return [...previous, director]
        }
        })
    }

    const country = <Autocomplete
    className={classes.countries}
    options={countryList}
    getOptionLabel={(option)=> option.name}
    isOptionEqualToValue={
        (option, value) => {
            return option.countryid === value.countryid
        }
    }
    renderInput={(params) => <TextField {...params} label="Country"/>}
    name="countryid"
    onChange={handleCountryPick}
  />



    useEffect(() => {
        setTotalPages(Math.ceil(bestDirectors.length / itemsPerPage));
        setPage(1);
      }, [bestDirectors]);

      useEffect(()=>{
        (async() => {
              try {
                  const [countryResponse, filmsResponse] = await Promise.all([
                      fetch('http://localhost:5000/api/films/countries'),
                      fetch('http://localhost:5000/api/films/getAllPlus')
                  ]);
                  if (!countryResponse.ok || !filmsResponse.ok) {
                      throw new Error('No se pudieron cargar los datos de directores.');
                  }

                  const [countries, films] = await Promise.all([
                      countryResponse.json(),
                      filmsResponse.json()
                  ]);
                  setCountryList(countries);
                  setDirectorFilms(films);
              } catch (error) {
                  setFilmsError(error.message || 'No se pudieron cargar las películas.');
              } finally {
                  setFilmsLoading(false);
              }
          })();
    
      },[]);

    return (
        <React.Fragment>
            <div className={classes.commandrow}>
                <div className={classes.best_avg}>
                Minimun films <input className={classes.best_avg_input} onChange={handleMinimumChange}></input>
                <div className={classes.country_input}>
                {country}
                </div>
                <button  onClick={handleBestDirectorSearch}>Best rating</button>
                </div>     
                
            </div>
            
            <div className={classes.list}>
                {bestDirectors.slice((page-1)*itemsPerPage, page*itemsPerPage).map((item, idx) => 
                    <div key={item.directorid} className={classes.datarow} 
                    onClick={() => showFilms(item.directorid)}>
                        <span>{(idx+1) + ((page-1)*itemsPerPage)}</span><b className={classes.directorname}> {item.directorname}</b><span className={classes.avg}>{item.avrg.toFixed(2)}</span><span className={classes.totals}>{item.totalfilms}</span><span className={classes.country}><img alt='flag' src={`/flags/${item.directorcountry.trim()}.png`}></img></span>
                    {selectedDirectors.includes(item.directorid) && <div className={classes.directorDetails}>
                      {filmsLoading && <div>Cargando películas...</div>}
                      {filmsError && <div role="alert">{filmsError}</div>}
                      {!filmsLoading && !filmsError && <>
                        <div className={classes.postercontainer}>
                        {directorFilms.filter((record)=>{return record.directorid === item.directorid}).map(film =>
                            <div className={classes.posterlist} key={film.id}>
                                <img alt='poster' src={`/assets/${film.poster}`}></img>
                                {film.rating !== null && film.rating !== undefined && <div className={classes.posterraiting}>{film.rating}</div>}
                                <div className={classes.postername} onClick={(event)=> {event.stopPropagation(); navigate(`/film/${film.id}`)}}>{film.title}</div>
                            </div>)
                        }
                        </div>
                        <DirectorTimeline
                            films={directorFilms.filter((film) => film.directorid === item.directorid)}
                            directorName={item.directorname}
                        />
                      </>}
                    </div>}
                </div>
                )
                }
            </div>
            <div>
                {bestDirectors && <Pagination
                count={totalPages}
                page={page}
                defaultPage={1}
                showFirstButton
                showLastButton
                onChange={handleChange}
                />}
            </div>
        </React.Fragment>
    )
}

export default Directors