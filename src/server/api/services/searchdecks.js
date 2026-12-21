'use strict';

/** 
 * @module SearchDeck
 */

import Deck from '../models/deck'
import User from '../models/user'
import {decode} from 'html-entities';

const mongoose = require('mongoose')

var ObjectId = mongoose.Types.ObjectId;

/**
 * Search deck given various parameters
 * 
 * @param {object} request HTTP request
 * @param {object} response HTTP response
 * @param {function} next function callback
 */
module.exports = async ({query:params, user}, response, next) => {
    try {
        const limit = 24;
        let query = {
            deleted: 0,
            private: 0
        }

        const options = {
            select: '-_id cards datemodified datecreated deckid description name userid valid sets triggers attributes favoriteusers favoritecount myfavorite',
            sort: { datecreated: -1 },
            page: params.page || 1,
            limit: limit,
            populate: [
                {
                    path: 'cards',
                    limit: 20
                },
                {
                    path: 'userid',
                    options: {
                        select: 'name'
                    }
                }
            ],
            customLabels: {
                docs: 'decks',
                totalDocs: 'totalDecks',
                page: 'page',
                totalPages: 'totalPages'
            },
            useCustomCountFn: () => Deck.countDocuments(query).exec()
        }

        if( params.invalid === undefined ){//valid decks only be default
            query.valid = true;
        }

        //Filter by one set
        if( params.set ){
            query.sets = params.set;
        }

        if( params.neoset ){
            query.neo_sets = ObjectId(params.neoset);
        }

        if( params.lang ){
            query.lang = params.lang;
        }

        if( params.text ){
            const regex = new RegExp(params.text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&"), 'gi');
            query.name = regex;
        }

        if( params.username ){
            if( params.username === 'true' ){
                query.userid = user._id;
            }
            else{
                let finduser = await User.findOne({name: decode(params.username)});
                if( finduser ){
                    query.userid = finduser._id;
                }
            }

            //if the logged in user is querying their own decks, return private decks
            if(user && user._id.equals( ObjectId(query.userid) )){
                delete query.private
            }
        }

        if( params.userid ){
            if( params.userid === 'true' ){
                query.userid = user._id;
            }
            else{
                query.userid = params.user;
            }
        }

        if( params.favorites ){
            query.favoriteusers = query.userid ? query.userid : user._id;
            delete query.userid;//requesting favorites will any deck a user has favorited, ie ones they didnt make
        }

        if( params.attributes ){
            query['attributes.name'] = Array.isArray(params.attributes) ? { $all: params.attributes} : params.attributes;
        }

        if( params.cards ){
            query['cards'] =  { $all: params.cards };
        }  

        if( params.triggers && Array.isArray(params.triggers) && params.triggers.length > 0 ){

            const triggers = params.triggers.slice(0, 2); // Limit to a maximum of 2 triggers

            if (triggers.length === 1) {
                // Single trigger, match at least one occurrence
                query['triggers'] = triggers[0];
            } else if (triggers[0] === triggers[1]) {
                // Two identical triggers, match at least two occurrences
                query['$expr'] = {
                    $gte: [
                        {
                            $size: {
                                $filter: {
                                    input: { $ifNull: ['$triggers', []] }, // Ensure `triggers` is an array
                                    as: 'trigger',
                                    cond: { $eq: ['$$trigger', triggers[0]] }
                                }
                            }
                        },
                        2
                    ]
                };
            } else {
                // Two different triggers, match both
                query['triggers'] = { $all: triggers };
            }
        }    

        const result = await Deck.paginate(query, options);
        let decks = result.decks;

        decks.forEach(function(deck) {
            if(user && deck.favoriteusers.includes(user._id)) {
                deck.myfavorite = true;
            }

            deck.favoriteusers = undefined; // Don't ever want to give this to the user
        });

        response.status(200).json({
            ...result,
            decks: decks,
            pagelimit: limit
        });
        
    } catch (error) {
        console.log(error);
        response.status(500).json({
            error: true,
            message: 'Something went wrong'
        });
    }
}