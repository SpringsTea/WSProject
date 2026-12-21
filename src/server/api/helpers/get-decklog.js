'use strict';

import axios from 'axios';
import { DECKLOG_JP_RELAY_URL, DECKLOG_EN_RELAY_URL, DECKLOG_JP_RELAY_TOKEN } from '../../config/secrets/CloudFlare.js';

//This feature uses a free cloudflare worker to get around bushi blocking my server from making requests to decklog
module.exports = async(decklogid, lang = 'EN') => {
    const DECKLOG = lang === 'EN' ? DECKLOG_EN_RELAY_URL : DECKLOG_JP_RELAY_URL;
    const decklogdataurl = `${DECKLOG}/view/${decklogid}`;

    const headers = {
        'Authorization': `Bearer ${DECKLOG_JP_RELAY_TOKEN}`
    }

    const request = axios.post(decklogdataurl, {}, {
        headers
    })
    .then(({data}) => {
        return data;
    })

    return request;
}