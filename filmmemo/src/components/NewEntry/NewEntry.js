import classes from './NewEntry.module.css';
import  Autocomplete  from '@mui/material/Autocomplete';
import { useEffect, useState} from 'react';
import TextField from '@mui/material/TextField';
import Rating from '@mui/material/Rating';
import { Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import * as React from 'react';
import { FilmRecord } from '../../shared/models/FilmRecord';
import FilmrecordContext from '../../shared/context/records-context';
import { Link, useParams } from 'react-router-dom';

let dataModel = {
    country: '',
    director2: '',
    directorid: '',
    directorname: '',
    id: '',
    name: '',
    poster: '',
    ratedate: '',
    ratehour: '',
    rating:'',
    title: '',
    yearFilm: ''
}

const NewEntry = () => {
    const [isLoading, setIsLoading] = useState(false)
    const [countryList, setCountryList] = useState([]);
    const [directors, setDirectors] = useState([]);
    const [isNewDirector, setIsNewDirector] = useState(false);
    const [newDirector, setNewDirector] = useState({name:'', country:''});
    const [isSavingDirector, setIsSavingDirector] = useState(false);
    const [directorSaveError, setDirectorSaveError] = useState('');
    const [directorSaveMessage, setDirectorSaveMessage] = useState('');
    const [duplicateMatches, setDuplicateMatches] = useState([]);
    const [isDuplicateDialogOpen, setIsDuplicateDialogOpen] = useState(false);
    const [saveError, setSaveError] = useState('');
    const allrecords = React.useContext(FilmrecordContext)
    const getDirectors = async () => {
        const response = await fetch('http://localhost:5000/api/directors/alldirectors')
        const directors = await response.json();
        setDirectors(directors);
    }
    const filmID = useParams().id;
    const [filmData, setFilmData] = useState(dataModel);

    const onChangeInput = (event) => {
        setFilmData((currentData)=>{
            return {...currentData, [event.target.name]: event.target.value}
        })
    }

    const onChangeCountry = (e,v) => {
        if(v){
            setFilmData((currentData)=>{
                return  {...currentData, countryid: v.countryid, country:v.countryid, name: v.name}
            })
        }
    }   


    const onChangeDirector = (e,v ) => {
        if(v){
            setFilmData((currentData)=>{
               return {...currentData, directorid: v.id, directorname: v.directorname}
            }
            )
        }
    }

    const country = <Autocomplete
    className={`${classes.inputs} ${classes.countries}`}
    options={countryList}
    getOptionLabel={(option)=> option.name}
    isOptionEqualToValue={
        (option, value) => {
            return option.countryid === value.countryid
        }
    }
    renderInput={(params) => <TextField {...params} label="Country"/>}
    name="countryid"
    value={{countryid:filmData.country, name:filmData.name}}
    onChange={onChangeCountry}
    // onInputChange={(event, newValue) => {
    //      if (newValue.length === 0){
    //         return
    //      }
    //     }}
    />

    const director = <Autocomplete
    className={`${classes.inputs} ${classes.countries}`}
    options={directors}
    selectOnFocus
    clearOnBlur
    getOptionLabel={(option) => option.directorname}
    isOptionEqualToValue = {(option, value)=>{
     return option.id === value.id
    }
    }
    onInputChange={(event, newValue) => {
         if (newValue.length >= 3 && directors.length < 1){
            getDirectors();
         }
        }}
    renderInput={(params) => <TextField {...params} label="Director"/>}
    onFocus={()=> {setIsNewDirector(false); getDirectors()}}
    value={{directorname: filmData.directorname, id:filmData.directorid}}
    onChange={onChangeDirector}
    />

/* https://stackoverflow.com/questions/46118340/i-cant-edit-text-field-in-material-ui */

    const title = <TextField label="Títol" variant='outlined' name="title" className={classes.inputs} value={filmData.title} style={{width:500}} onChange={onChangeInput}/>

    const year = <TextField label="Year" variant='outlined' name="yearFilm" className={classes.inputs} value={filmData.yearFilm} style={{width:100}} onChange={onChangeInput}/>

    const directorName = <TextField label="Nom" variant='outlined' className={classes.inputs} style={{width:300}} onBlur={(e) => { setNewDirector({...newDirector, name:e.target.value})}}/>

    const directorCountry = <Autocomplete 
            className={`${classes.inputs}`} 
            options={countryList}
            getOptionLabel={(option)=> option.name}
            isOptionEqualToValue={(option, value) => option.countryid === value.countryid}
            renderInput={(params) => <TextField {...params} label="Country" />}
            style={{width:200}}
            onChange={(e,v,r) => {setNewDirector({...newDirector, country: v.countryid})}}
            />
    


    const handleNewDirector = () => {
        setIsNewDirector(true);
    }

    const submitData = async (confirmDuplicates = false) => {
      const currentYear = new Date().getFullYear();
      const titleValue = String(filmData.title || '').trim();
      const posterValue = String(filmData.poster || '').trim();
      const allvalidated = titleValue
        && Number(filmData.yearFilm) > 1800
        && Number(filmData.yearFilm) <= currentYear
        && filmData.country
        && filmData.directorid
        && posterValue;

      if (!allvalidated) {
        alert('no todos los campos son validos')
        return
      }

      let record = new FilmRecord();
      record.title = titleValue;
      record.year = filmData.yearFilm;
      record.country = filmData.country;
      record.director = filmData.directorid;
      record.rate = filmData.rating || null;
      record.poster = posterValue;
      setSaveError('');
      setIsLoading(true);

        try{
         if (filmID){
           record.id = filmID
           const requestOptions = {
               method: 'POST',
               headers: { 'Content-Type': 'application/json'},
               body: JSON.stringify(record)
           };

           const response = await fetch('http://localhost:5000/api/films/update', requestOptions);
           if (!response.ok) {
               throw new Error(`No se pudo guardar la película (${response.status}).`);
           }
           allrecords.update();
           window.location.reload();
         } else {
           const requestOptions = {
               method: 'POST',
               headers: { 'Content-Type': 'application/json'},
               body: JSON.stringify({...record, confirmDuplicates})
           };
           const response = await fetch('http://localhost:5000/api/films', requestOptions);

           if (response.status === 409) {
               const result = await response.json();
               setDuplicateMatches(result.duplicates || []);
               setIsDuplicateDialogOpen(true);
               return;
           }

           if (!response.ok) {
               throw new Error(`No se pudo guardar la película (${response.status}).`);
           }

           allrecords.update();
           window.location.reload();
         }
        } catch (error){
           setSaveError(error.message || 'No se pudo guardar la película.');
        } finally {
           setIsLoading(false);
        }
    }

    const submitDirector = async () => {
        if (!newDirector.name || !newDirector.country){
            setDirectorSaveError('falta per omplir nom o pais del director');
            return;
        }

        setIsSavingDirector(true);
        setDirectorSaveError('');
        const requestOptions = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json'},
            body: JSON.stringify(newDirector)
        };

        try {
            const response = await fetch('http://localhost:5000/api/directors', requestOptions);
            if (!response.ok) {
                throw new Error(`No se pudo guardar el director (${response.status}).`);
            }
            sessionStorage.setItem('newDirectorSaved', 'true');
            window.location.reload();
        } catch (error){
            setDirectorSaveError(error.message || 'No se pudo guardar el director.');
            setIsSavingDirector(false);
        }
    }

    useEffect(()=>{
        if (sessionStorage.getItem('newDirectorSaved') === 'true') {
            sessionStorage.removeItem('newDirectorSaved');
            setDirectorSaveMessage('guardat correctament');
        }

        (async() => {
            const response = await fetch('http://localhost:5000/api/films/countries');
            const countries = await response.json();
            setCountryList(countries);
        })();

        if(filmID){
            // console.log(filmID)
            (async() => {
                const response = await fetch(`http://localhost:5000/api/films/getFilm/?id=${filmID}`);
                const filmdata = await response.json();
            setFilmData(filmdata[0]);
            })();
        }
    },[]);

    // useEffect(()=> {
    //     console.log(lastfiveexample);
    // },[lastfiveexample])

    return (
    <React.Fragment>
      {directorSaveMessage && <p role="status">{directorSaveMessage}</p>}

      <div className={classes.flex}>
        <div className={classes.wrapper}>
            <div className={classes.half}>
                <div className={classes.row}>
                {title}
                {year}
                 </div>
                <div>
                {country}
                </div>
                <div className={classes.row}>
                {director}
                <div onClick={handleNewDirector} className={classes.newD}>Nou director</div>
                </div>
                {isNewDirector && <div className={`${classes.newDirArea}`}>
                <div className={`${classes.row}`}>
                    {directorName}
                    {directorCountry}
                </div>
                <button
                    type="button"
                    className={classes.sendDir}
                    onClick={submitDirector}
                    disabled={isSavingDirector}
                >
                    {isSavingDirector ? 'Guardant...' : 'Enviar'}
                </button>
                {directorSaveError && <p role="alert">{directorSaveError}</p>}
            </div>}
            </div>
            <div className={classes.half}>
            <div className={classes.attach_wrapper}>
            {filmData.poster && <div className={classes.poster}>
            <img alt='poster' src={`/assets/${filmData.poster}`}></img>
            </div>} 
            <TextField label="Poster" variant='outlined' name='poster' className={classes.inputs} value={filmData.poster} style={{width:400}} onChange={onChangeInput}/>
            <h3>Nota</h3>
            <Rating name="rating" min={1} max={10} value={+filmData.rating ?? 0}  onChange={onChangeInput}/>
            </div>
            </div>
       
        </div>

    
      </div>
     
     <div className={classes.submit}>      
     {isLoading && <CircularProgress/>}
     {saveError && <p role="alert">{saveError}</p>}
     <Button variant="contained" onClick={() => submitData()} disabled={isLoading}>Enviar</Button>
    </div>

    <Dialog
        open={isDuplicateDialogOpen}
        onClose={() => setIsDuplicateDialogOpen(false)}
        aria-labelledby="duplicate-film-dialog-title"
        PaperProps={{ className: classes.duplicateDialog }}
    >
        <DialogTitle id="duplicate-film-dialog-title" className={classes.duplicateDialogTitle}>
            Posibles coincidencias
        </DialogTitle>
        <DialogContent className={classes.duplicateDialogContent}>
            <p>He encontrado registros que podrían corresponder a esta película:</p>
            <ul className={classes.duplicateList}>
                {duplicateMatches.map((film) => (
                    <li key={film.id}>
                        <Link to={`/film/${film.id}`}>{film.title}</Link>
                        <div>
                            Año: {film.yearFilm || 'desconocido'} · Director: {film.directorname || 'desconocido'}
                        </div>
                        <div>{film.reasons.join('; ')}</div>
                    </li>
                ))}
            </ul>
            <p>¿Seguro que quieres guardar igualmente?</p>
        </DialogContent>
        <DialogActions className={classes.duplicateDialogActions}>
            <Button className={classes.cancelDuplicateButton} onClick={() => setIsDuplicateDialogOpen(false)}>No</Button>
            <Button className={classes.confirmDuplicateButton} onClick={() => submitData(true)} disabled={isLoading}>
                Sí, guardar
            </Button>
        </DialogActions>
    </Dialog>
    </React.Fragment>

    )
}

export default NewEntry