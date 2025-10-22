var express = require('express');
var router = express.Router();
let users = require('../schemas/users');
let roles = require('../schemas/roles');

const { Authentication } = require('../utils/authHandler');
const { uploadAFileWithField, uploadMultiFilesWithField } = require('../utils/uploadHandler');

router.get('/', async function(req, res, next) {
    let allUsers = await users.find({isDeleted:false}).populate({
        path: 'role',
        select:'name'
    });
    res.send({
        success:true,
        data:allUsers
    });
});

router.get('/:id', async function(req, res, next) {
    try {
        let getUser = await users.findById(req.params.id);
        if (!getUser || getUser.isDeleted) {
            throw new Error("ID not found");
        }
        res.send({
            success:true,
            data:getUser
        });
    } catch (error) {
        res.status(404).send({
            success:false,
            message: error.message
        });
    }
});

router.post('/', async function(req, res, next) {
    try {
        let roleName = req.body.role ? req.body.role : "USER";
        let role = await roles.findOne({name: roleName});
        
        if (!role) {
            return res.status(400).send({ success: false, message: `Role '${roleName}' không tìm thấy.` });
        }

        let roleId = role._id;
        let newUser = new users({
            username: req.body.username,
            email: req.body.email,
            password: req.body.password,
            role: roleId
        });
        await newUser.save();
        res.send({
            success:true,
            data:newUser
        });
    } catch (error) {
        res.status(500).send({ success: false, message: 'Tạo user thất bại', error: error.message });
    }
});

router.put('/:id', async function(req, res, next) {
    try {
        let user = await users.findById(req.params.id);
        if (!user || user.isDeleted) {
            return res.status(404).send({ success: false, message: 'User không tìm thấy.' });
        }

        user.email = req.body.email ? req.body.email : user.email;
        user.fullName = req.body.fullName ? req.body.fullName : user.fullName;
        
        if (req.body.password) {
            user.password = req.body.password;
        }

        await user.save();
        res.send({
            success:true,
            data:user
        });
    } catch (error) {
        res.status(500).send({ success: false, message: 'Cập nhật thất bại', error: error.message });
    }
});

router.post(
    '/avatar', 
    Authentication, 
    uploadAFileWithField('avatar'), 
    async function(req, res, next) {
        try {
            if (!req.file) {
                return res.status(400).send({ success: false, message: 'Không có file nào được tải lên.' });
            }

            const userId = req.userId;
            const avatarURL = '/images/' + req.file.filename;

            const updatedUser = await users.findByIdAndUpdate(
                userId,
                { avatarURL: avatarURL },
                { new: true } 
            );

            res.send({
                success: true,
                message: 'Upload avatar thành công!',
                data: updatedUser
            });

        } catch (error) {
            res.status(500).send({ success: false, message: 'Lỗi server', error: error.message });
        }
    }
);

router.post(
    '/upload-multiple', 
    uploadMultiFilesWithField('photos'), 
    (req, res) => {
        try {
            if (!req.files || req.files.length === 0) {
                return res.status(400).send({ success: false, message: 'Không có file nào được tải lên.' });
            }

            const filePaths = req.files.map(file => `/images/${file.filename}`);
            
            res.send({
                success: true,
                message: `Đã tải lên ${req.files.length} files.`,
                data: filePaths
            });
        } catch (error) {
            res.status(500).send({ success: false, message: 'Lỗi server', error: error.message });
        }
    }
);

module.exports = router;