import { buildCountryEvolution, buildCountryEvolutionYears } from './Stats';

let nextFilmId = 1;
const makeFilm = (country, year, rating, title = `Film ${rating}`) => ({
    id: nextFilmId++,
    country,
    ratedate: `${year}-06-01`,
    rating,
    title,
    poster: `${title}.jpg`
});

test('selects the highest-rated poster per year and excludes countries with twenty or fewer votes', () => {
    const films = [
        ...Array.from({ length: 19 }, () => makeFilm('USA', 2020, 6)),
        makeFilm('USA', 2020, 8, 'Best in 2020'),
        makeFilm('USA', 2020, 8, 'Tied best in 2020'),
        makeFilm('USA', 2022, 9, 'Best in 2022'),
        ...Array.from({ length: 20 }, () => makeFilm('FRA', 2020, 10))
    ];

    const countries = buildCountryEvolution(films, [{ country: 'USA', name: 'United States' }]);

    expect(countries).toHaveLength(1);
    expect(countries[0].voteCount).toBe(22);
    expect(countries[0].bestFilmsByYear['2020']).toEqual([
        expect.objectContaining({ title: 'Best in 2020', rating: 8, poster: 'Best in 2020.jpg' }),
        expect.objectContaining({ title: 'Tied best in 2020', rating: 8, poster: 'Tied best in 2020.jpg' })
    ]);
    expect(countries[0].bestFilmsByYear['2022']).toEqual([
        expect.objectContaining({ title: 'Best in 2022', rating: 9, poster: 'Best in 2022.jpg' })
    ]);
    expect(buildCountryEvolutionYears(films)).toEqual(['2020', '2021', '2022']);
});

test('ignores records without a valid rated year or rating', () => {
    const films = [
        ...Array.from({ length: 20 }, () => makeFilm('USA', 2020, 8)),
        makeFilm('USA', 2020, null),
        { country: 'USA', ratedate: null, rating: 10 }
    ];

    expect(buildCountryEvolution(films, [{ country: 'USA', name: 'United States' }])).toEqual([]);
});
