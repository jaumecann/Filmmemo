import { LastFive } from '../../components/LastFive/LastFive';
import * as React from 'react'
import { SameDay } from '../SameDay/SameDay';
import LookupFilm from '../LookupFilm/LookupFilm';
import DirectorRecovery from '../DirectorRecovery/DirectorRecovery';

const Home = () => {
    return (
        <React.Fragment>
            <div>
            <LookupFilm/>
            </div>
            <div>
            <SameDay/>
            </div>
            <div>
            <LastFive/>
            </div>
            <DirectorRecovery/>
        </React.Fragment>
    )
}

export default Home