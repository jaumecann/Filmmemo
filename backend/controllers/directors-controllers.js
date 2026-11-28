const sqlquery = require('../utils/database')
const querystrings = require('../utils/sql-dark-corner');

const getDirectors = async (req, res, next) =>{
    const alldirectors = await sqlquery(querystrings.alldirectors);
    res.json(alldirectors.recordsets[0])
    return next();
    }
    
const insert = async (req, res, next) => {
    
    const {name, country} = req.body

    const query = `INSERT INTO Directors(directorname, directorcountry) VALUES ('${name}', '${country}')`
    try {
        await sqlquery(query);
        res.sendStatus(200);
    }
    catch(e){
        return next(e);
    }
}

const getBest = async (req, res, next) => {
    const minimum = req.query.min === undefined ? 1 : Number(req.query.min);
    const country = req.query.country;
    const orderByOldestVote = req.query.order === 'oldest';
    const minimumAverage = req.query.minAverage === undefined ? null : Number(req.query.minAverage);

    if (!Number.isInteger(minimum) || minimum < 1) {
        return res.status(400).json({ message: 'min must be a positive integer.' });
    }
    if (minimumAverage !== null && (!Number.isFinite(minimumAverage) || minimumAverage < 0 || minimumAverage > 10)) {
        return res.status(400).json({ message: 'minAverage must be a number between 0 and 10.' });
    }
    if (country && !/^[A-Za-z0-9]{1,10}$/.test(country)) {
        return res.status(400).json({ message: 'country must be a valid country code.' });
    }

    const topLimit = orderByOldestVote ? 'TOP (20) ' : '';
    const lastVoteColumn = orderByOldestVote ? ', MAX(f.ratedate) AS lastVote' : '';
    let query = `SELECT ${topLimit}directorname, directorid, directorcountry, AVG(CAST(rating AS DECIMAL(4, 2))) AS avrg, COUNT(*) as totalfilms, STRING_AGG(f.id, ',') AS film_ids${lastVoteColumn} FROM [Filmmemo].[dbo].[FilmRecord] f
    JOIN Directors d ON f.directorid = d.id`

    if(country){
        query += ` WHERE d.directorcountry = '${country}' and rating is not null`
    } else {
        query += ` WHERE rating is not null`
    }

    query += (` GROUP BY directorid, directorname, directorcountry
    HAVING COUNT(*) >= ${minimum}${minimumAverage === null ? '' : ` AND AVG(CAST(rating AS DECIMAL(4, 2))) >= ${minimumAverage}`}
    ORDER BY ${orderByOldestVote ? 'lastVote ASC, avrg DESC' : 'avrg DESC'}`)

    
        // query = `SELECT directorname, directorid, directorcountry, AVG(CAST(rating AS DECIMAL(4, 2))) AS avrg, COUNT(*) as totalfilms, STRING_AGG(f.id, ',') AS film_ids
        // FROM [Filmmemo].[dbo].[FilmRecord] f
        // JOIN Directors d ON f.directorid = d.id
        // WHERE d.directorcountry = '${country}'
        // GROUP BY directorid, directorname, directorcountry
        // HAVING COUNT(*) >= ${minimum}
        // ORDER BY avrg DESC`

    console.log(query)
    try{
        const rankDirectors = await sqlquery(query);
        res.json(rankDirectors.recordsets[0])
        return next();
    }catch(e){
        return next(e)
    }
}


exports.getDirectors = getDirectors;  
exports.insert = insert;
exports.getBest = getBest;
